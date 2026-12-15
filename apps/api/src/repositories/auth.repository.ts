import { and, eq, isNull } from 'drizzle-orm';
import type { Database } from '../db/index.js';
import { refreshTokens, users } from '../db/schema.js';

export interface UserRecord {
  id: string;
  nameEncrypted: string;
  emailEncrypted: string;
  emailHash: string;
  passwordHash: string;
  createdAt: Date;
}

export interface CreateUserData {
  nameEncrypted: string;
  emailEncrypted: string;
  emailHash: string;
  passwordHash: string;
}

export interface RefreshTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

export interface CreateRefreshTokenData {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface AuthRepository {
  findUserByEmailHash(emailHash: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  createUser(data: CreateUserData): Promise<UserRecord>;
  createRefreshToken(data: CreateRefreshTokenData): Promise<RefreshTokenRecord>;
  findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  revokeRefreshTokenById(id: string, revokedAt: Date): Promise<void>;
  revokeRefreshTokenByHash(tokenHash: string, revokedAt: Date): Promise<void>;
}

/* v8 ignore start */
export class DrizzleAuthRepository implements AuthRepository {
  constructor(private readonly db: Database) {}

  public async findUserByEmailHash(emailHash: string): Promise<UserRecord | null> {
    const [row] = await this.db
      .select()
      .from(users)
      .where(eq(users.emailHash, emailHash))
      .limit(1);
    return row ?? null;
  }

  public async findUserById(id: string): Promise<UserRecord | null> {
    const [row] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return row ?? null;
  }

  public async createUser(data: CreateUserData): Promise<UserRecord> {
    const [created] = await this.db.insert(users).values(data).returning();
    if (created === undefined) {
      throw new Error('Failed to create user');
    }
    return created;
  }

  public async createRefreshToken(
    data: CreateRefreshTokenData,
  ): Promise<RefreshTokenRecord> {
    const [created] = await this.db.insert(refreshTokens).values(data).returning();
    if (created === undefined) {
      throw new Error('Failed to create refresh token');
    }
    return created;
  }

  public async findRefreshTokenByHash(
    tokenHash: string,
  ): Promise<RefreshTokenRecord | null> {
    const [row] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1);
    return row ?? null;
  }

  public async revokeRefreshTokenById(id: string, revokedAt: Date): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.revokedAt)));
  }

  public async revokeRefreshTokenByHash(
    tokenHash: string,
    revokedAt: Date,
  ): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt })
      .where(
        and(eq(refreshTokens.tokenHash, tokenHash), isNull(refreshTokens.revokedAt)),
      );
  }
}
/* v8 ignore stop */
