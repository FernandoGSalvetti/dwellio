import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ErrorCode } from '@dwellio/shared';
import { buildApp } from '../app.js';
import type {
  PushTokenRecord,
  PushTokenRepository,
} from '../repositories/push-token.repository.js';
import { JwtService } from '../services/jwt.service.js';
import { PushTokenService } from '../services/push-token.service.js';

class InMemoryPushTokenRepository implements PushTokenRepository {
  public readonly tokens = new Map<string, PushTokenRecord>();

  public async upsert(
    userId: string,
    expoPushToken: string,
  ): Promise<PushTokenRecord> {
    const existing = this.tokens.get(expoPushToken);
    if (existing !== undefined) {
      existing.userId = userId;
      return existing;
    }

    const record: PushTokenRecord = {
      id: randomUUID(),
      userId,
      expoPushToken,
      createdAt: new Date(),
    };
    this.tokens.set(expoPushToken, record);
    return record;
  }
}

describe('POST /me/push-tokens', () => {
  it('rejects unauthenticated requests with 401 and invalid payload with 400', async () => {
    const repo = new InMemoryPushTokenRepository();
    const jwtService = new JwtService('jwt-push-secret-with-at-least-32-chars', '15m');
    const pushTokenService = new PushTokenService(repo);
    const app = buildApp({ pushTokenService, jwtService });

    const unauthRes = await app.inject({
      method: 'POST',
      url: '/me/push-tokens',
      payload: { expoPushToken: 'ExponentPushToken[abc]' },
    });
    expect(unauthRes.statusCode).toBe(401);
    expect(unauthRes.json()).toMatchObject({
      error: { code: ErrorCode.UNAUTHORIZED },
    });

    const token = await jwtService.signAccessToken('user-1');
    const invalidRes = await app.inject({
      method: 'POST',
      url: '/me/push-tokens',
      headers: { authorization: `Bearer ${token}` },
      payload: { expoPushToken: '   ' },
    });
    expect(invalidRes.statusCode).toBe(400);
    expect(invalidRes.json()).toMatchObject({
      error: { code: ErrorCode.VALIDATION_ERROR },
    });
  });

  it('registers and updates push token idempotently using authenticated user id only', async () => {
    const repo = new InMemoryPushTokenRepository();
    const jwtService = new JwtService('jwt-push-secret-with-at-least-32-chars', '15m');
    const pushTokenService = new PushTokenService(repo);
    const app = buildApp({ pushTokenService, jwtService });

    const tokenUser1 = await jwtService.signAccessToken('user-1');
    const firstRes = await app.inject({
      method: 'POST',
      url: '/me/push-tokens',
      headers: { authorization: `Bearer ${tokenUser1}` },
      payload: {
        expoPushToken: 'ExponentPushToken[device-1]',
        userId: 'spoofed-user-id',
      },
    });
    expect(firstRes.statusCode).toBe(200);
    const firstBody = firstRes.json() as { id: string; expoPushToken: string };
    expect(firstBody.expoPushToken).toBe('ExponentPushToken[device-1]');
    expect(repo.tokens.get('ExponentPushToken[device-1]')?.userId).toBe('user-1');

    const tokenUser2 = await jwtService.signAccessToken('user-2');
    const secondRes = await app.inject({
      method: 'POST',
      url: '/me/push-tokens',
      headers: { authorization: `Bearer ${tokenUser2}` },
      payload: { expoPushToken: 'ExponentPushToken[device-1]' },
    });
    expect(secondRes.statusCode).toBe(200);
    expect((secondRes.json() as { id: string }).id).toBe(firstBody.id);
    expect(repo.tokens.size).toBe(1);
    expect(repo.tokens.get('ExponentPushToken[device-1]')?.userId).toBe('user-2');
  });
});
