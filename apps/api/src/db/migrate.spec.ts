import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getTableConfig } from 'drizzle-orm/pg-core';
import { type QueryResultRow } from 'pg';
import { describe, expect, it } from 'vitest';
import { createDb } from './index.js';
import * as schema from './schema.js';
import {
  computeChecksum,
  runMigrations,
  type MigrationClient,
  type QueryResultLike,
} from './migrate.js';

interface RecordedQuery {
  sql: string;
  params?: readonly unknown[];
}

const createMockClient = (options?: {
  alreadyApplied?: string[];
  failOnSqlContaining?: string;
}): { client: MigrationClient; queries: RecordedQuery[] } => {
  const queries: RecordedQuery[] = [];
  const applied = options?.alreadyApplied ?? [];

  const client: MigrationClient = {
    query: async <TRow extends QueryResultRow = QueryResultRow>(
      sql: string,
      params?: readonly unknown[],
    ): Promise<QueryResultLike<TRow>> => {
      queries.push(params !== undefined ? { sql, params } : { sql });

      if (
        options?.failOnSqlContaining !== undefined &&
        sql.includes(options.failOnSqlContaining)
      ) {
        throw new Error('Simulated migration failure');
      }

      if (sql.startsWith('SELECT migration_name FROM migration_audit')) {
        return {
          rows: applied.map((name) => ({ migration_name: name })) as unknown as TRow[],
        };
      }

      return { rows: [] };
    },
  };

  return { client, queries };
};

describe('db/index & db/migrate', () => {
  it('defines all v1 tables with expected foreign keys and primary keys', () => {
    const tables = [
      schema.users,
      schema.refreshTokens,
      schema.households,
      schema.householdMembers,
      schema.tasks,
      schema.pushTokens,
      schema.migrationAudit,
    ];

    for (const table of tables) {
      const config = getTableConfig(table);
      for (const fk of config.foreignKeys) {
        expect(fk.reference().foreignColumns.length).toBeGreaterThan(0);
      }
    }

    expect(getTableConfig(schema.users).name).toBe('users');
    expect(getTableConfig(schema.refreshTokens).foreignKeys).toHaveLength(1);
    expect(getTableConfig(schema.households).name).toBe('households');
    expect(getTableConfig(schema.householdMembers).foreignKeys).toHaveLength(2);
    expect(getTableConfig(schema.householdMembers).primaryKeys).toHaveLength(1);
    expect(getTableConfig(schema.tasks).foreignKeys).toHaveLength(2);
    expect(getTableConfig(schema.pushTokens).foreignKeys).toHaveLength(1);
    expect(getTableConfig(schema.migrationAudit).name).toBe('migration_audit');
  });

  it('creates a drizzle database connection and closes pool cleanly', async () => {
    const connection = createDb('postgresql://dwellio:dwellio@localhost:5432/dwellio');
    expect(connection.db).toBeDefined();
    expect(connection.pool).toBeDefined();
    await connection.close();
  });

  it('applies pending migrations in order and skips already applied ones', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dwellio-mig-'));
    try {
      await writeFile(join(dir, '0000_init.sql'), 'CREATE TABLE test_a (id int);', 'utf8');
      await writeFile(join(dir, '0001_next.sql'), 'CREATE TABLE test_b (id int);', 'utf8');
      await writeFile(join(dir, 'README.txt'), 'ignored', 'utf8');

      const { client, queries } = createMockClient({
        alreadyApplied: ['0000_init.sql'],
      });

      const result = await runMigrations(client, dir);

      expect(result).toEqual({
        applied: ['0001_next.sql'],
        skipped: ['0000_init.sql'],
      });

      const insertQuery = queries.find((q) =>
        q.sql.startsWith('INSERT INTO migration_audit'),
      );
      expect(insertQuery?.params).toEqual([
        '0001_next.sql',
        computeChecksum('CREATE TABLE test_b (id int);'),
        'applied',
      ]);
      expect(queries.some((q) => q.sql === 'COMMIT')).toBe(true);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('rolls back transaction and rethrows error when a migration fails', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dwellio-mig-fail-'));
    try {
      await writeFile(join(dir, '0000_broken.sql'), 'BROKEN SQL;', 'utf8');

      const { client, queries } = createMockClient({
        failOnSqlContaining: 'BROKEN SQL;',
      });

      await expect(runMigrations(client, dir)).rejects.toThrowError(
        'Simulated migration failure',
      );
      expect(queries.some((q) => q.sql === 'ROLLBACK')).toBe(true);
      expect(queries.some((q) => q.sql === 'COMMIT')).toBe(false);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
