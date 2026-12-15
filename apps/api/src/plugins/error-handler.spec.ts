import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { AppError, ErrorCode } from '@dwellio/shared';
import { buildApp } from '../app.js';

describe('registerErrorHandler', () => {
  it('formats AppError with its statusCode and numeric ErrorCode', async () => {
    const app = buildApp();
    app.get('/app-error', async () => {
      throw new AppError({
        code: ErrorCode.CONFLICT,
        statusCode: 409,
        message: 'Email already registered',
        details: { field: 'email' },
      });
    });

    const response = await app.inject({ method: 'GET', url: '/app-error' });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({
      error: {
        code: 409,
        message: 'Email already registered',
        details: { field: 'email' },
      },
    });
  });

  it('formats ZodError as HTTP 400 VALIDATION_ERROR', async () => {
    const app = buildApp();
    const bodySchema = z.object({ title: z.string().min(3) });
    app.post('/zod-error', async (request) => {
      bodySchema.parse(request.body);
      return { ok: true };
    });

    const response = await app.inject({
      method: 'POST',
      url: '/zod-error',
      payload: { title: 'a' },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Validation failed',
      },
    });
  });

  it('formats unexpected errors as HTTP 500 without leaking stack or secret details', async () => {
    const app = buildApp();
    app.get('/unexpected', async () => {
      throw new Error('sensitive-db-secret-value');
    });

    const response = await app.inject({ method: 'GET', url: '/unexpected' });
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      error: {
        code: ErrorCode.INTERNAL_ERROR,
        message: 'Internal server error',
      },
    });
    expect(response.body).not.toContain('sensitive-db-secret-value');
  });
});
