import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { Pool, type QueryResultRow } from 'pg';
import { loadEnv } from '../config/env.js';

export interface QueryResultLike<TRow extends QueryResultRow = QueryResultRow> {
  rows: TRow[];
}

export interface MigrationClient {
  query: <TRow extends QueryResultRow = QueryResultRow>(
    sql: string,
    params?: readonly unknown[],
  ) => Promise<QueryResultLike<TRow>>;
}

export interface MigrationRunResult {
  applied: string[];
  skipped: string[];
}

const ENSURE_AUDIT_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS "migration_audit" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "migration_name" text NOT NULL UNIQUE,
  "checksum" text NOT NULL,
  "status" text NOT NULL,
  "applied_at" timestamp with time zone DEFAULT now() NOT NULL
);
`;

export const computeChecksum = (content: string): string => {
  return createHash('sha256').update(content, 'utf8').digest('hex');
};

export const runMigrations = async (
  client: MigrationClient,
  migrationsDir: string,
): Promise<MigrationRunResult> => {
  await client.query(ENSURE_AUDIT_TABLE_SQL);

  const entries = await readdir(migrationsDir);
  const sqlFiles = entries.filter((file) => file.endsWith('.sql')).sort();

  const existingResult = await client.query<{ migration_name: string }>(
    'SELECT migration_name FROM migration_audit WHERE status = $1',
    ['applied'],
  );
  const appliedSet = new Set(existingResult.rows.map((row) => row.migration_name));

  const applied: string[] = [];
  const skipped: string[] = [];

  for (const fileName of sqlFiles) {
    if (appliedSet.has(fileName)) {
      skipped.push(fileName);
      continue;
    }

    const sqlContent = await readFile(join(migrationsDir, fileName), 'utf8');
    const checksum = computeChecksum(sqlContent);

    await client.query('BEGIN');
    try {
      await client.query(sqlContent);
      await client.query(
        'INSERT INTO migration_audit (migration_name, checksum, status) VALUES ($1, $2, $3)',
        [fileName, checksum, 'applied'],
      );
      await client.query('COMMIT');
      applied.push(fileName);
    } catch (error: unknown) {
      await client.query('ROLLBACK');
      throw error;
    }
  }

  return { applied, skipped };
};

/* v8 ignore start */
const isDirectExecution =
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  dotenv.config();
  dotenv.config({
    path: resolve(fileURLToPath(new URL('../../../../.env', import.meta.url))),
  });
  const env = loadEnv();
  const pool = new Pool({ connectionString: env.DATABASE_URL });
  const migrationsDir = resolve(fileURLToPath(new URL('../../drizzle', import.meta.url)));

  const client = await pool.connect();
  try {
    const result = await runMigrations(
      {
        query: <TRow extends QueryResultRow = QueryResultRow>(
          sql: string,
          params?: readonly unknown[],
        ) => client.query<TRow>(sql, params ? [...params] : undefined),
      },
      migrationsDir,
    );
    console.log(
      `Migrations finished. Applied: ${result.applied.length}, Skipped: ${result.skipped.length}`,
    );
  } finally {
    client.release();
    await pool.end();
  }
}
/* v8 ignore stop */
