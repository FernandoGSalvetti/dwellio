import { expect, test } from 'vitest';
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