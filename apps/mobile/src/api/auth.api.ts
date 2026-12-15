import type {
  AuthSessionResponseDto,
  LoginInput,
  LogoutInput,
  RegisterInput,
} from '@dwellio/shared';
import { ApiClient } from '../lib/api-client.js';
import { useAuthStore } from '../stores/auth.store.js';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export const apiClient = new ApiClient({
  baseUrl: API_BASE_URL,
  getTokens: () => {
    const { accessToken, refreshToken } = useAuthStore.getState();
    if (accessToken === null || refreshToken === null) {
      return null;
    }
    return { accessToken, refreshToken };
  },
  onTokensRefreshed: async (tokens) => {
    await useAuthStore.getState().updateTokens(tokens);
  },
  onAuthFailure: async () => {
    await useAuthStore.getState().clearSession();
  },
});

export const authApi = {
  register: (input: RegisterInput) =>
    apiClient.request<AuthSessionResponseDto>('/auth/register', {
      method: 'POST',
      body: input,
      skipAuth: true,
    }),

  login: (input: LoginInput) =>
    apiClient.request<AuthSessionResponseDto>('/auth/login', {
      method: 'POST',
      body: input,
      skipAuth: true,
    }),

  logout: (input: LogoutInput) =>
    apiClient.request<void>('/auth/logout', {
      method: 'POST',
      body: input,
      skipAuth: true,
    }),
};
