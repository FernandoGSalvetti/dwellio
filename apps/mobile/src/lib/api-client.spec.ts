import { describe, expect, it, vi } from 'vitest';
import { AppError, ErrorCode } from '@dwellio/shared';
import { ApiClient, type FetchLike } from './api-client.js';
import type { StoredTokens } from './token-storage.js';

describe('ApiClient', () => {
  it('refreshes tokens once on 401 and retries original request', async () => {
    let tokens: StoredTokens | null = {
      accessToken: 'expired-access',
      refreshToken: 'valid-refresh',
    };

    const mockFetch = vi
      .fn<FetchLike>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { code: 401, message: 'Expired' } }),
          { status: 401 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            accessToken: 'new-access',
            refreshToken: 'new-refresh',
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'home-1', name: 'Casa' }), {
          status: 200,
        }),
      );

    const onAuthFailure = vi.fn().mockResolvedValue(undefined);
    const client = new ApiClient({
      baseUrl: 'http://localhost:3000',
      fetchFn: mockFetch,
      getTokens: () => tokens,
      onTokensRefreshed: async (next) => {
        tokens = next;
      },
      onAuthFailure,
    });

    const result = await client.request<{ id: string; name: string }>('/home');
    expect(result).toEqual({ id: 'home-1', name: 'Casa' });
    expect(tokens).toEqual({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    });
    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(onAuthFailure).not.toHaveBeenCalled();
  });

  it('calls onAuthFailure and never loops when refresh fails or on /auth/login 401', async () => {
    const tokens: StoredTokens = {
      accessToken: 'expired-access',
      refreshToken: 'revoked-refresh',
    };

    const mockFetch = vi
      .fn<FetchLike>()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }));

    const onAuthFailure = vi.fn().mockResolvedValue(undefined);
    const client = new ApiClient({
      baseUrl: 'http://localhost:3000',
      fetchFn: mockFetch,
      getTokens: () => tokens,
      onTokensRefreshed: async () => {},
      onAuthFailure,
    });

    await expect(client.request('/home')).rejects.toBeInstanceOf(AppError);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(onAuthFailure).toHaveBeenCalledTimes(1);

    // /auth/login 401 must not trigger refresh
    const loginFetch = vi
      .fn<FetchLike>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: { code: ErrorCode.UNAUTHORIZED, message: 'Invalid credentials' },
          }),
          { status: 401 },
        ),
      );
    const loginClient = new ApiClient({
      baseUrl: 'http://localhost:3000',
      fetchFn: loginFetch,
      getTokens: () => tokens,
      onTokensRefreshed: async () => {},
      onAuthFailure,
    });

    await expect(
      loginClient.request('/auth/login', { method: 'POST', body: {}, skipAuth: true }),
    ).rejects.toMatchObject({ code: ErrorCode.UNAUTHORIZED, statusCode: 401 });
    expect(loginFetch).toHaveBeenCalledTimes(1);
  });
});
