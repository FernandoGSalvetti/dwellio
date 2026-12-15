import { describe, expect, it } from 'vitest';
import {
  AppError,
  ErrorCode,
  emailSchema,
  nonEmptyStringSchema,
  normalizeEmail,
  uuidSchema,
} from './index.js';

describe('@dwellio/shared', () => {
  it('normalizes emails by trimming and lowercasing', () => {
    expect(normalizeEmail('  User@Example.COM  ')).toBe('user@example.com');
  });

  it('validates and normalizes emails via emailSchema', () => {
    expect(emailSchema.parse('  Test@Dwellio.App ')).toBe('test@dwellio.app');
    expect(() => emailSchema.parse('not-an-email')).toThrow();
  });

  it('validates uuidSchema and nonEmptyStringSchema', () => {
    const validUuid = '550e8400-e29b-41d4-a716-446655440000';
    expect(uuidSchema.parse(validUuid)).toBe(validUuid);
    expect(() => uuidSchema.parse('invalid-uuid')).toThrow();

    expect(nonEmptyStringSchema.parse('  Clean kitchen  ')).toBe('Clean kitchen');
    expect(() => nonEmptyStringSchema.parse('   ')).toThrow();
  });

  it('serializes AppError with numeric ErrorCode and optional details', () => {
    const withoutDetails = new AppError({
      code: ErrorCode.UNAUTHORIZED,
      statusCode: 401,
      message: 'Authentication required',
    });

    expect(withoutDetails.name).toBe('AppError');
    expect(withoutDetails.code).toBe(401);
    expect(withoutDetails.statusCode).toBe(401);
    expect(withoutDetails.toJSON()).toEqual({
      error: {
        code: 401,
        message: 'Authentication required',
      },
    });

    const withDetails = new AppError({
      code: ErrorCode.VALIDATION_ERROR,
      statusCode: 400,
      message: 'Invalid input',
      details: { field: 'email' },
    });

    expect(withDetails.toJSON()).toEqual({
      error: {
        code: 400,
        message: 'Invalid input',
        details: { field: 'email' },
      },
    });
  });
});
