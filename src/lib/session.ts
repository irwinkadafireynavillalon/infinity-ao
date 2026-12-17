import * as Crypto from 'expo-crypto';

import { authClient, clearAuthTokens, getBearerToken, tokenStorage } from './auth';

const IDENTITY_KEY = 'infinityao_identity';

interface Identity {
  email: string;
  password: string;
}

const readIdentity = (): Identity | null => {
  const raw = tokenStorage.getItem(IDENTITY_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Identity;
  } catch {
    return null;
  }
};

/** React Native's engine has no `globalThis.crypto`: the identity's secret comes from Expo's. */
const randomCode = async (): Promise<string> => {
  const bytes = await Crypto.getRandomBytesAsync(16);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
};

/**
 * Sign-in answers with the session token; the bearer JWT the API service verifies arrives on the
 * next authenticated call, so one session read right after sign-in captures it.
 */
const refreshJwt = async (): Promise<boolean> => {
  await authClient.getSession().catch(() => undefined);
  return Boolean(await getBearerToken());
};

const provision = async (): Promise<boolean> => {
  const existing = readIdentity();
  if (existing) {
    const result = await authClient.signIn.email({ email: existing.email, password: existing.password });
    if (!result.error && (await refreshJwt())) return true;
    // The stored identity is gone (a re-provision wiped the database): start a fresh one.
    await clearAuthTokens();
    await tokenStorage.deleteItem(IDENTITY_KEY);
  }

  const identity: Identity = {
    email: `infinity-${await randomCode()}@device.invalid`,
    password: await randomCode(),
  };
  const created = await authClient.signUp.email({
    email: identity.email,
    password: identity.password,
    name: 'Infinity AO',
  });
  if (created.error) {
    console.error('[session] sign-up failed', created.error.status);
    return false;
  }
  tokenStorage.setItem(IDENTITY_KEY, JSON.stringify(identity));
  return refreshJwt();
};

/** One provisioning at a time: the shell and a first message can both ask for it. */
let inFlight: Promise<boolean> | null = null;

/**
 * The app is a single owner's instrument, and the document's onboarding has no account step:
 * so the first launch creates this device's own identity once, keeps it in the keychain, and
 * signs in with it from then on. The session is what lets the backend answer for this person and
 * apply their own AI limits — it is not a gate the user has to pass.
 */
export async function ensureSession(): Promise<boolean> {
  if (await getBearerToken()) return true;
  if (inFlight) return inFlight;

  inFlight = provision().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

/** Called when the API answers 401: the stored JWT expired, so the session is signed in again. */
export async function renewSession(): Promise<boolean> {
  await clearAuthTokens();
  return ensureSession();
}
