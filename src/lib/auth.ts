import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** The `auth` and `api` rows of the project's dev backend. Here, never in app.json. */
export const AUTH_URL: string = 'https://auth-7d2cc627-f761-44da-9272-47cf1da353cc-dev.api.newlyapp.com';
export const API_URL: string = 'https://api-7d2cc627-f761-44da-9272-47cf1da353cc-dev.api.newlyapp.com';

export const APP_SCHEME: string = [Constants.expoConfig?.scheme].flat()[0] ?? 'expobase';

const BEARER_TOKEN_KEY = 'infinityao_bearer_token';

/** SecureStore can refuse every write on a build installed without the keychain
 *  entitlement; the in-memory fallback keeps sign-in working for the session. */
const memoryStore = new Map<string, string>();

const nativeStorage = {
  getItem: (key: string): string | null => {
    try {
      const value = SecureStore.getItem(key);
      if (value != null) return value;
    } catch {
      /* keychain unavailable — fall through to memory */
    }
    return memoryStore.get(key) ?? null;
  },
  getItemAsync: async (key: string): Promise<string | null> => nativeStorage.getItem(key),
  setItem: (key: string, value: string): void => {
    try {
      SecureStore.setItem(key, value);
      memoryStore.delete(key);
    } catch {
      memoryStore.set(key, value);
    }
  },
  setItemAsync: async (key: string, value: string): Promise<void> => nativeStorage.setItem(key, value),
  deleteItem: async (key: string): Promise<void> => {
    memoryStore.delete(key);
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      /* nothing stored */
    }
  },
};

const webStorage = {
  getItem: (key: string): string | null => localStorage.getItem(key),
  getItemAsync: async (key: string): Promise<string | null> => localStorage.getItem(key),
  setItem: (key: string, value: string): void => localStorage.setItem(key, value),
  setItemAsync: async (key: string, value: string): Promise<void> => localStorage.setItem(key, value),
  deleteItem: async (key: string): Promise<void> => localStorage.removeItem(key),
};

/** localStorage on web, keychain with an in-memory fallback on native. */
export const tokenStorage = Platform.OS === 'web' ? webStorage : nativeStorage;

export const authClient = createAuthClient({
  baseURL: AUTH_URL,
  plugins: [
    expoClient({ scheme: APP_SCHEME, storagePrefix: 'infinityao', storage: tokenStorage }),
  ],
  fetchOptions: {
    // The api service verifies the JWT from `set-auth-jwt`; the session token is not one.
    onSuccess: async (ctx: { response: Response }) => {
      const jwt = ctx.response.headers.get('set-auth-jwt');
      if (jwt) await setBearerToken(jwt);
    },
  },
});

export async function setBearerToken(token: string): Promise<void> {
  tokenStorage.setItem(BEARER_TOKEN_KEY, token);
}

export async function getBearerToken(): Promise<string | null> {
  return tokenStorage.getItem(BEARER_TOKEN_KEY);
}

export async function clearAuthTokens(): Promise<void> {
  await tokenStorage.deleteItem(BEARER_TOKEN_KEY);
}
