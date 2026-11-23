/**
 * The signed-in person: their company's origin, the Better Auth session
 * token (sent as Authorization: Bearer, src/auth.ts on the server) and who
 * they are. Kept in SecureStore; read synchronously at launch so the first
 * screen already knows whether to show sign-in.
 */
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';

export interface SessionUser {
  id: string;
  name: string;
  username: string | null;
  email: string;
  /** Better Auth role: OPS decides proposals, AGENT reads. */
  role: 'OPS' | 'AGENT';
}

export interface Session {
  origin: string;
  token: string;
  user: SessionUser;
}

const KEY = 'voltrus.session';
const LAST_COMPANY = 'voltrus.lastCompany';

function load(): Session | null {
  try {
    const raw = SecureStore.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    return parsed.origin && parsed.token && parsed.user ? parsed : null;
  } catch {
    return null;
  }
}

let current: Session | null = load();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function getSession(): Session | null {
  return current;
}

export function setSession(next: Session | null): void {
  current = next;
  if (next) {
    SecureStore.setItem(KEY, JSON.stringify(next));
    SecureStore.setItem(LAST_COMPANY, next.origin);
  } else {
    void SecureStore.deleteItemAsync(KEY);
  }
  emit();
}

export function lastCompany(): string | null {
  return SecureStore.getItem(LAST_COMPANY);
}

export function useSession(): Session | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
}
