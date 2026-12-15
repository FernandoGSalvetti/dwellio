import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ErrorCode } from '@dwellio/shared';
import { buildApp } from '../app.js';
import type {
  AuthRepository,
  CreateRefreshTokenData,
  CreateUserData,
  RefreshTokenRecord,
  UserRecord,
} from '../repositories/auth.repository.js';
import { AuthService } from '../services/auth.service.js';
import { CryptoService } from '../services/crypto.service.js';
import { JwtService } from '../services/jwt.service.js';
import { PasswordService } from '../services/password.service.js';

class InMemoryAuthRepository implements AuthRepository {
  public readonly users = new Map<string, UserRecord>();
  public readonly tokens = new Map<string, RefreshTokenRecord>();

  public async findUserByEmailHash(emailHash: string): Promise<UserRecord | null> {
    for (const user of this.users.values()) {
      if (user.emailHash === emailHash) {
        return user;
      }
    }
    return null;
  }

  public async findUserById(id: string): Promise<UserRecord | null> {
    return this.users.get(id) ?? null;
  }

  public async createUser(data: CreateUserData): Promise<UserRecord> {
    const record: UserRecord = {
      id: randomUUID(),
      ...data,
      createdAt: new Date(),
    };
    this.users.set(record.id, record);
    return record;
  }

  public async createRefreshToken(
    data: CreateRefreshTokenData,
  ): Promise<RefreshTokenRecord> {
    const record: RefreshTokenRecord = {
      id: randomUUID(),
      ...data,
      revokedAt: null,
      createdAt: new Date(),
    };
    this.tokens.set(record.id, record);
    return record;
  }

  public async findRefreshTokenByHash(
    tokenHash: string,
  ): Promise<RefreshTokenRecord | null> {
    for (const token of this.tokens.values()) {
      if (token.tokenHash === tokenHash) {
        return token;
      }
    }
    return null;
  }

  public async revokeRefreshTokenById(id: string, revokedAt: Date): Promise<void> {
    const token = this.tokens.get(id);
    if (token !== undefined && token.revokedAt === null) {
      token.revokedAt = revokedAt;
    }
  }

  public async revokeRefreshTokenByHash(
    tokenHash: string,
    revokedAt: Date,
  ): Promise<void> {
    for (const token of this.tokens.values()) {
      if (token.tokenHash === tokenHash && token.revokedAt === null) {
        token.revokedAt = revokedAt;
      }
    }
  }
}

const createTestContext = () => {
  const authRepository = new InMemoryAuthRepository();
  const cryptoService = new CryptoService(
    '0123456789abcdef'.repeat(4),
    'hmac-secret-for-auth-tests-32-chars',
  );
  const passwordService = new PasswordService();
  const jwtService = new JwtService('jwt-secret-for-auth-tests-32-chars', '15m');
  const authService = new AuthService({
    authRepository,
    cryptoService,
    passwordService,
    jwtService,
    refreshTokenTtlDays: 30,
  });
  const app = buildApp({ authService, jwtService });
  return { app, authRepository, cryptoService };
};

describe('auth routes', () => {
  it('registers a user, encrypts PII, hashes refresh token, and rejects duplicate email', async () => {
    const { app, authRepository } = createTestContext();

    const registerRes = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        name: 'Fernando Salvetti',
        email: '  Fernando@Dwellio.App ',
        password: 'StrongPassword123',
      },
    });

    expect(registerRes.statusCode).toBe(201);
    const body = registerRes.json() as {
      user: { id: string; name: string; email: string };
      accessToken: string;
      refreshToken: string;
    };
    expect(body.user.name).toBe('Fernando Salvetti');
    expect(body.user.email).toBe('fernando@dwellio.app');
    expect(body.accessToken).toBeTruthy();
    expect(body.refreshToken).toBeTruthy();

    const storedUser = authRepository.users.get(body.user.id);
    expect(storedUser?.nameEncrypted).not.toContain('Fernando');
    expect(storedUser?.emailEncrypted).not.toContain('fernando@dwellio.app');
    expect(storedUser?.passwordHash.startsWith('$argon2id$')).toBe(true);

    const storedToken = [...authRepository.tokens.values()][0];
    expect(storedToken?.tokenHash).not.toBe(body.refreshToken);

    const duplicateRes = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        name: 'Other',
        email: 'FERNANDO@dwellio.app',
        password: 'StrongPassword123',
      },
    });
    expect(duplicateRes.statusCode).toBe(409);
    expect(duplicateRes.json()).toMatchObject({
      error: { code: ErrorCode.CONFLICT },
    });
  });

  it('logs in with valid credentials and returns generic 401 on wrong email or password', async () => {
    const { app } = createTestContext();

    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        name: 'Alice',
        email: 'alice@dwellio.app',
        password: 'StrongPassword123',
      },
    });

    const okRes = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email: '  ALICE@dwellio.app ',
        password: 'StrongPassword123',
      },
    });
    expect(okRes.statusCode).toBe(200);
    expect(okRes.json()).toMatchObject({
      user: { name: 'Alice', email: 'alice@dwellio.app' },
    });

    const unknownEmailRes = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'ghost@dwellio.app', password: 'StrongPassword123' },
    });
    const wrongPassRes = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'alice@dwellio.app', password: 'WrongPassword123' },
    });

    expect(unknownEmailRes.statusCode).toBe(401);
    expect(wrongPassRes.statusCode).toBe(401);
    expect(unknownEmailRes.json()).toEqual(wrongPassRes.json());
  });

  it('rotates refresh token, rejects reused or expired refresh token, and revokes on logout', async () => {
    const { app, authRepository } = createTestContext();

    const registerRes = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        name: 'Bob',
        email: 'bob@dwellio.app',
        password: 'StrongPassword123',
      },
    });
    const { refreshToken: firstToken } = registerRes.json() as {
      refreshToken: string;
    };

    const refreshRes = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: { refreshToken: firstToken },
    });
    expect(refreshRes.statusCode).toBe(200);
    const { refreshToken: secondToken } = refreshRes.json() as {
      refreshToken: string;
    };
    expect(secondToken).not.toBe(firstToken);

    const reuseOldRes = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: { refreshToken: firstToken },
    });
    expect(reuseOldRes.statusCode).toBe(401);

    const logoutRes = await app.inject({
      method: 'POST',
      url: '/auth/logout',
      payload: { refreshToken: secondToken },
    });
    expect(logoutRes.statusCode).toBe(204);

    const afterLogoutRes = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: { refreshToken: secondToken },
    });
    expect(afterLogoutRes.statusCode).toBe(401);

    // Expire a token manually to verify expiry rejection
    const loginRes = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'bob@dwellio.app', password: 'StrongPassword123' },
    });
    const { refreshToken: thirdToken } = loginRes.json() as {
      refreshToken: string;
    };
    for (const token of authRepository.tokens.values()) {
      if (token.revokedAt === null) {
        token.expiresAt = new Date(Date.now() - 1000);
      }
    }
    const expiredRes = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: { refreshToken: thirdToken },
    });
    expect(expiredRes.statusCode).toBe(401);
  });
});
