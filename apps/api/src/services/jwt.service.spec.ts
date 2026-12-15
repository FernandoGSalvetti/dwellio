import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { AppError, ErrorCode } from '@dwellio/shared';
import { JwtService } from './jwt.service.js';

const TEST_SECRET = 'jwt-test-secret-with-at-least-32-characters';

describe('JwtService', () => {
  it('validates secret length in constructor', () => {
    expect(() => new JwtService('too-short')).toThrowError(/JWT_ACCESS_SECRET/);
  });

  it('signs and verifies a valid access token', async () => {
    const jwtService = new JwtService(TEST_SECRET, '15m');
    const token = await jwtService.signAccessToken('user-123');
    const payload = await jwtService.verifyAccessToken(token);

    expect(payload).toEqual({ userId: 'user-123' });
  });

  it('rejects token signed with a different secret or malformed token', async () => {
    const jwtService = new JwtService(TEST_SECRET, '15m');
    const otherService = new JwtService('another-secret-with-at-least-32-chars', '15m');
    const foreignToken = await otherService.signAccessToken('user-123');

    await expect(jwtService.verifyAccessToken(foreignToken)).rejects.toMatchObject({
      code: ErrorCode.UNAUTHORIZED,
      statusCode: 401,
    });
    await expect(jwtService.verifyAccessToken('not-a-jwt')).rejects.toBeInstanceOf(
      AppError,
    );
  });

  it('rejects expired tokens and tokens missing sub claim', async () => {
    const jwtService = new JwtService(TEST_SECRET, '15m');
    const secretKey = new TextEncoder().encode(TEST_SECRET);

    const expiredToken = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('user-123')
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(secretKey);

    await expect(jwtService.verifyAccessToken(expiredToken)).rejects.toMatchObject({
      code: ErrorCode.UNAUTHORIZED,
      statusCode: 401,
    });

    const missingSubToken = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('5m')
      .sign(secretKey);

    await expect(jwtService.verifyAccessToken(missingSubToken)).rejects.toMatchObject({
      code: ErrorCode.UNAUTHORIZED,
      statusCode: 401,
      message: 'Invalid access token subject',
    });
  });
});
