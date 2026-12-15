import { expect, test } from 'vitest';
import { AppError, ErrorCode, normalizeEmail } from '@dwellio/shared';
import { buildApp } from './app.js';


test('app should return ok when GET /health is called', async () => {
    const app = buildApp();
    const { body } = await app.inject({ method: 'GET', url: '/health' });
    const parsedBody = JSON.parse(body);
    expect(parsedBody).toMatchObject({ status: 'ok' })
})

test('app should return refreshed when POST /health is called', async () => {
    const app = buildApp();
    const { body } = await app.inject({ method: 'POST', url: '/health', body: {} });
    const parsedBody = JSON.parse(body);
    expect(parsedBody).toMatchObject({ status: 'refresh' })
})

test('api should consume @dwellio/shared errors and utils via ESM', () => {
    expect(normalizeEmail('  Api@Dwellio.App ')).toBe('api@dwellio.app');
    const error = new AppError({
        code: ErrorCode.NOT_FOUND,
        statusCode: 404,
        message: 'Resource not found',
    });
    expect(error.toJSON()).toEqual({
        error: {
            code: 404,
            message: 'Resource not found',
        },
    });
})