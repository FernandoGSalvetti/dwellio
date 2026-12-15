import { describe, expect, it } from 'vitest';
import {
  AppError,
  ErrorCode,
  applyInviteSchema,
  createHomeSchema,
  createTaskSchema,
  emailSchema,
  listTasksQuerySchema,
  loginSchema,
  logoutSchema,
  nonEmptyStringSchema,
  normalizeEmail,
  refreshTokenSchema,
  registerPushTokenSchema,
  registerSchema,
  taskIdParamsSchema,
  updateTaskSchema,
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

  it('validates auth and push token schemas', () => {
    expect(
      registerSchema.parse({
        name: '  Fernando ',
        email: '  Dev@Dwellio.App ',
        password: 'StrongPassword123',
      }),
    ).toEqual({
      name: 'Fernando',
      email: 'dev@dwellio.app',
      password: 'StrongPassword123',
    });

    expect(() =>
      registerSchema.parse({
        name: 'Fernando',
        email: 'dev@dwellio.app',
        password: 'short',
      }),
    ).toThrow();

    expect(
      loginSchema.parse({ email: 'DEV@Dwellio.App', password: 'any' }),
    ).toEqual({ email: 'dev@dwellio.app', password: 'any' });

    expect(refreshTokenSchema.parse({ refreshToken: 'tok-123' })).toEqual({
      refreshToken: 'tok-123',
    });
    expect(logoutSchema.parse({ refreshToken: 'tok-123' })).toEqual({
      refreshToken: 'tok-123',
    });
    expect(
      registerPushTokenSchema.parse({ expoPushToken: 'ExponentPushToken[abc]' }),
    ).toEqual({ expoPushToken: 'ExponentPushToken[abc]' });
  });

  it('validates household schemas and normalizes inviteCode to uppercase', () => {
    expect(createHomeSchema.parse({ name: '  Casa Salvetti  ' })).toEqual({
      name: 'Casa Salvetti',
    });
    expect(() => createHomeSchema.parse({ name: '   ' })).toThrow();

    expect(applyInviteSchema.parse({ inviteCode: '  a7k9m2p4  ' })).toEqual({
      inviteCode: 'A7K9M2P4',
    });
  });

  it('validates task schemas', () => {
    const validUuid = '550e8400-e29b-41d4-a716-446655440000';
    expect(
      createTaskSchema.parse({
        title: '  Take out trash ',
        dueAt: '2026-12-16T18:00:00.000Z',
        assignedToUserId: validUuid,
      }),
    ).toEqual({
      title: 'Take out trash',
      dueAt: '2026-12-16T18:00:00.000Z',
      assignedToUserId: validUuid,
    });

    expect(updateTaskSchema.parse({ completed: true })).toEqual({ completed: true });
    expect(() => updateTaskSchema.parse({})).toThrow();
    expect(listTasksQuerySchema.parse({ assignedTo: 'me' })).toEqual({
      assignedTo: 'me',
    });
    expect(taskIdParamsSchema.parse({ id: validUuid })).toEqual({ id: validUuid });
  });
});
