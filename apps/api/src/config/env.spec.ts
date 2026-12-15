import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.js';

const validEnvSource: NodeJS.ProcessEnv = {
  PORT: '3333',
  CORS_ORIGIN: 'http://localhost:8081,http://192.168.0.70:8081',
  DATABASE_URL: 'postgresql://dwellio:dwellio@localhost:5432/dwellio',
  ENCRYPTION_KEY: 'a'.repeat(64),
  ENCRYPTION_HMAC_KEY: 'b'.repeat(32),
  JWT_ACCESS_SECRET: 'c'.repeat(32),
  JWT_ACCESS_TTL: '15m',
  REFRESH_TOKEN_TTL_DAYS: '30',
  NOTIFICATION_LEAD_MINUTES: '20',
};

describe('loadEnv', () => {
  it('parses valid environment variables with coercion', () => {
    const env = loadEnv(validEnvSource);
    expect(env).toEqual({
      PORT: 3333,
      CORS_ORIGIN: 'http://localhost:8081,http://192.168.0.70:8081',
      DATABASE_URL: 'postgresql://dwellio:dwellio@localhost:5432/dwellio',
      ENCRYPTION_KEY: 'a'.repeat(64),
      ENCRYPTION_HMAC_KEY: 'b'.repeat(32),
      JWT_ACCESS_SECRET: 'c'.repeat(32),
      JWT_ACCESS_TTL: '15m',
      REFRESH_TOKEN_TTL_DAYS: 30,
      NOTIFICATION_LEAD_MINUTES: 20,
    });
  });

  it('applies default values for PORT, JWT_ACCESS_TTL and REFRESH_TOKEN_TTL_DAYS', () => {
    const env = loadEnv({
      DATABASE_URL: validEnvSource.DATABASE_URL,
      ENCRYPTION_KEY: validEnvSource.ENCRYPTION_KEY,
      ENCRYPTION_HMAC_KEY: validEnvSource.ENCRYPTION_HMAC_KEY,
      JWT_ACCESS_SECRET: validEnvSource.JWT_ACCESS_SECRET,
    });

    expect(env.PORT).toBe(3000);
    expect(env.CORS_ORIGIN).toBe('http://localhost:8081');
    expect(env.JWT_ACCESS_TTL).toBe('15m');
    expect(env.REFRESH_TOKEN_TTL_DAYS).toBe(30);
    expect(env.NOTIFICATION_LEAD_MINUTES).toBe(15);
  });

  it('fails fast when required variables are missing or malformed without leaking secret values', () => {
    const badSecret = 'super-secret-short-value';
    expect(() =>
      loadEnv({
        DATABASE_URL: '',
        ENCRYPTION_KEY: 'not-64-hex',
        ENCRYPTION_HMAC_KEY: badSecret,
        JWT_ACCESS_SECRET: badSecret,
      }),
    ).toThrowError(/Invalid environment configuration/);

    try {
      loadEnv({
        DATABASE_URL: 'postgresql://localhost/db',
        ENCRYPTION_KEY: badSecret,
        ENCRYPTION_HMAC_KEY: 'b'.repeat(32),
        JWT_ACCESS_SECRET: 'c'.repeat(32),
      });
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).not.toContain(badSecret);
      expect((error as Error).message).toContain('ENCRYPTION_KEY');
    }
  });
});
