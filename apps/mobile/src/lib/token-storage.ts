import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

export interface TokenStorage {
  getTokens(): Promise<StoredTokens | null>;
  saveTokens(tokens: StoredTokens): Promise<void>;
  clearTokens(): Promise<void>;
}

const ACCESS_TOKEN_KEY = 'dwellio_access_token';
const REFRESH_TOKEN_KEY = 'dwellio_refresh_token';

const isWeb = (): boolean => Platform.OS === 'web';

const getWebStorage = (): Storage | null => {
  if (typeof globalThis !== 'undefined' && 'sessionStorage' in globalThis) {
    return (globalThis as unknown as { sessionStorage: Storage }).sessionStorage;
  }
  return null;
};

export const secureTokenStorage: TokenStorage = {
  async getTokens(): Promise<StoredTokens | null> {
    if (isWeb()) {
      const storage = getWebStorage();
      const accessToken = storage?.getItem(ACCESS_TOKEN_KEY) ?? null;
      const refreshToken = storage?.getItem(REFRESH_TOKEN_KEY) ?? null;
      if (accessToken === null || refreshToken === null) {
        return null;
      }
      return { accessToken, refreshToken };
    }

    const [accessToken, refreshToken] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
    ]);
    if (accessToken === null || refreshToken === null) {
      return null;
    }
    return { accessToken, refreshToken };
  },

  async saveTokens(tokens: StoredTokens): Promise<void> {
    if (isWeb()) {
      const storage = getWebStorage();
      storage?.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
      storage?.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
      return;
    }

    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken),
    ]);
  },

  async clearTokens(): Promise<void> {
    if (isWeb()) {
      const storage = getWebStorage();
      storage?.removeItem(ACCESS_TOKEN_KEY);
      storage?.removeItem(REFRESH_TOKEN_KEY);
      return;
    }

    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);
  },
};
