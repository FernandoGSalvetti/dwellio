import { describe, expect, it } from 'vitest';
import { ErrorCode } from '@dwellio/shared';
import { buildApp } from '../app.js';
import { JwtService } from '../services/jwt.service.js';
import { createAuthGuard } from './auth-guard.js';

const TEST_SECRET = 'jwt-guard-secret-with-at-least-32-characters';

describe('createAuthGuard', () => {
  it('rejects requests without authorization header, with wrong prefix, or empty token', async () => {
    const jwtService = new JwtService(TEST_SECRET, '15m');
    const app = buildApp();
    app.get('/protected', { preHandler: createAuthGuard(jwtService) }, async (request) => {
      return { userId: request.user?.id };
    });

    const noHeader = await app.inject({ method: 'GET', url: '/protected' });
    expect(noHeader.statusCode).toBe(401);
    expect(noHeader.json()).toMatchObject({ error: { code: ErrorCode.UNAUTHORIZED } });

    const wrongPrefix = await app.inject({
      method: 'GET',
      url: '/protected',
      headers: { authorization: 'Basic abc123' },
    });
    expect(wrongPrefix.statusCode).toBe(401);

    const emptyToken = await app.inject({
      method: 'GET',
      url: '/protected',
      headers: { authorization: 'Bearer   ' },
    });
    expect(emptyToken.statusCode).toBe(401);
  });

  it('rejects invalid JWT and allows valid JWT populating request.user.id', async () => {
    const jwtService = new JwtService(TEST_SECRET, '15m');
    const app = buildApp();
    app.get('/protected', { preHandler: createAuthGuard(jwtService) }, async (request) => {
      return { userId: request.user?.id };
    });

    const invalid = await app.inject({
      method: 'GET',
      url: '/protected',
      headers: { authorization: 'Bearer invalid.jwt.token' },
    });
    expect(invalid.statusCode).toBe(401);

    const token = await jwtService.signAccessToken('user-abc');
    const valid = await app.inject({
      method: 'GET',
      url: '/protected',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(valid.statusCode).toBe(200);
    expect(valid.json()).toEqual({ userId: 'user-abc' });
  });
});
