import { create } from 'zustand';
import type { AuthUserDto } from '@dwellio/shared';
import {
  secureTokenStorage,
  type StoredTokens,
  type TokenStorage,
} from '../lib/token-storage.js';

export interface AuthState {
  user: AuthUserDto | null;
  accessToken: string | null;
  refreshToken: string | null;
  isHydrated: boolean;
  hydrate: (storage?: TokenStorage) => Promise<void>;
  setSession: (
    user: AuthUserDto,
    tokens: StoredTokens,
    storage?: TokenStorage,
  ) => Promise<void>;
  updateTokens: (
    tokens: StoredTokens,
    storage?: TokenStorage,
  ) => Promise<void>;
  clearSession: (storage?: TokenStorage) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isHydrated: false,

  hydrate: async (storage = secureTokenStorage) => {
    const tokens = await storage.getTokens();
    if (tokens !== null) {
      set({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        isHydrated: true,
      });
    } else {
      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isHydrated: true,
      });
    }
  },

  setSession: async (user, tokens, storage = secureTokenStorage) => {
    await storage.saveTokens(tokens);
    set({
      user,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      isHydrated: true,
    });
  },

  updateTokens: async (tokens, storage = secureTokenStorage) => {
    await storage.saveTokens(tokens);
    set({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  },

  clearSession: async (storage = secureTokenStorage) => {
    await storage.clearTokens();
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      isHydrated: true,
    });
  },
}));
