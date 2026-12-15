import { describe, expect, it, vi } from 'vitest';
import type { StoredTokens, TokenStorage } from '../lib/token-storage.js';

vi.mock('../lib/token-storage.js', () => ({
  secureTokenStorage: {
    getTokens: async () => null,
    saveTokens: async () => {},
    clearTokens: async () => {},
  },
}));

import { useAuthStore } from './auth.store.js';

const createMemoryStorage = (): TokenStorage => {
  let stored: StoredTokens | null = null;
  return {
    getTokens: async () => stored,
    saveTokens: async (tokens) => {
      stored = tokens;
    },
    clearTokens: async () => {
      stored = null;
    },
  };
};

describe('useAuthStore', () => {
  it('hydrates, sets session, updates tokens, and clears session', async () => {
    const storage = createMemoryStorage();

    await useAuthStore.getState().hydrate(storage);
    expect(useAuthStore.getState().isHydrated).toBe(true);
    expect(useAuthStore.getState().accessToken).toBeNull();

    await useAuthStore.getState().setSession(
      { id: 'u-1', name: 'Fernando', email: 'f@dwellio.app' },
      { accessToken: 'acc-1', refreshToken: 'ref-1' },
      storage,
    );
    expect(useAuthStore.getState().accessToken).toBe('acc-1');
    expect(await storage.getTokens()).toEqual({
      accessToken: 'acc-1',
      refreshToken: 'ref-1',
    });

    await useAuthStore
      .getState()
      .updateTokens({ accessToken: 'acc-2', refreshToken: 'ref-2' }, storage);
    expect(useAuthStore.getState().accessToken).toBe('acc-2');

    await useAuthStore.getState().clearSession(storage);
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(await storage.getTokens()).toBeNull();
  });
});
