import {
  AppError,
  ErrorCode,
  type AuthTokensResponseDto,
  type SerializedAppError,
} from '@dwellio/shared';
import type { StoredTokens } from './token-storage.js';

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export interface ApiClientConfig {
  baseUrl: string;
  fetchFn?: FetchLike;
  getTokens: () => StoredTokens | null;
  onTokensRefreshed: (tokens: StoredTokens) => Promise<void>;
  onAuthFailure: () => Promise<void>;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  skipAuth?: boolean;
}

const NO_REFRESH_PATHS = new Set(['/auth/login', '/auth/register', '/auth/refresh']);

const parseErrorBody = async (response: Response): Promise<AppError> => {
  try {
    const data = (await response.json()) as Partial<SerializedAppError>;
    if (
      data.error !== undefined &&
      typeof data.error.code === 'number' &&
      typeof data.error.message === 'string'
    ) {
      return new AppError({
        code: data.error.code,
        statusCode: response.status,
        message: data.error.message,
        ...(data.error.details !== undefined ? { details: data.error.details } : {}),
      });
    }
  } catch {
    // fallback below
  }
  return new AppError({
    code:
      response.status === 401
        ? ErrorCode.UNAUTHORIZED
        : response.status === 404
          ? ErrorCode.NOT_FOUND
          : response.status === 409
            ? ErrorCode.CONFLICT
            : ErrorCode.INTERNAL_ERROR,
    statusCode: response.status,
    message: `Request failed with status ${response.status}`,
  });
};

export class ApiClient {
  private readonly baseUrl: string;
  private readonly fetchFn: FetchLike;
  private readonly getTokens: () => StoredTokens | null;
  private readonly onTokensRefreshed: (tokens: StoredTokens) => Promise<void>;
  private readonly onAuthFailure: () => Promise<void>;
  private refreshPromise: Promise<StoredTokens | null> | null = null;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.fetchFn = config.fetchFn ?? ((url, init) => fetch(url, init));
    this.getTokens = config.getTokens;
    this.onTokensRefreshed = config.onTokensRefreshed;
    this.onAuthFailure = config.onAuthFailure;
  }

  public async request<TResponse>(
    path: string,
    options: RequestOptions = {},
  ): Promise<TResponse> {
    return this.executeRequest<TResponse>(path, options, false);
  }

  private async executeRequest<TResponse>(
    path: string,
    options: RequestOptions,
    hasRetried: boolean,
  ): Promise<TResponse> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const tokens = this.getTokens();
    if (!options.skipAuth && tokens?.accessToken) {
      headers.Authorization = `Bearer ${tokens.accessToken}`;
    }

    const response = await this.fetchFn(`${this.baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });

    if (
      response.status === 401 &&
      !hasRetried &&
      !options.skipAuth &&
      !NO_REFRESH_PATHS.has(path)
    ) {
      const refreshed = await this.tryRefreshTokens();
      if (refreshed !== null) {
        return this.executeRequest<TResponse>(path, options, true);
      }
      await this.onAuthFailure();
    }

    if (!response.ok) {
      throw await parseErrorBody(response);
    }

    if (response.status === 204) {
      return undefined as TResponse;
    }

    return (await response.json()) as TResponse;
  }

  private async tryRefreshTokens(): Promise<StoredTokens | null> {
    if (this.refreshPromise !== null) {
      return this.refreshPromise;
    }

    const currentTokens = this.getTokens();
    if (currentTokens === null || currentTokens.refreshToken.length === 0) {
      return null;
    }

    this.refreshPromise = (async () => {
      try {
        const response = await this.fetchFn(`${this.baseUrl}/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ refreshToken: currentTokens.refreshToken }),
        });

        if (!response.ok) {
          return null;
        }

        const nextTokens = (await response.json()) as AuthTokensResponseDto;
        await this.onTokensRefreshed(nextTokens);
        return nextTokens;
      } catch {
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }
}
