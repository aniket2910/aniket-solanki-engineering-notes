// The browser side of the server's /api/state/<key> (server/state.ts), and reading data the app kept
// in localStorage before everything moved to Postgres.

import { safeStorage } from './safeStorage';

export type StateReply = { data?: unknown; rev?: number; error?: string };

export async function stateCall(key: string, init?: RequestInit): Promise<{ status: number; body: StateReply }> {
  const res = await fetch(`api/state/${encodeURIComponent(key)}`, { ...init, headers: { 'Content-Type': 'application/json' } });
  if (!(res.headers.get('content-type') ?? '').includes('application/json')) throw new Error('No app server here, so nothing is saved.');
  return { status: res.status, body: (await res.json()) as StateReply };
}

/**
 * Where a document was kept before Postgres. It is merged in once, then cleared after the server
 * has it. `merge(server, old)` decides how; without it, the server wins unless it is still empty.
 */
export interface LegacySource<T> {
  read: () => T | null;
  clear: () => void;
  merge?: (server: T, old: T) => T;
}

/** The usual legacy source: one localStorage key holding the same JSON. */
export function legacyKey<T>(key: string, parse: (raw: unknown) => T | null, merge?: (server: T, old: T) => T): LegacySource<T> {
  return {
    read: () => {
      try {
        return parse(JSON.parse(safeStorage.get(key) ?? 'null'));
      } catch {
        return null;
      }
    },
    clear: () => safeStorage.remove(key),
    merge,
  };
}

export interface SyncedDocOptions<T> {
  /** The row in app_state, for example "dsa-progress". */
  key: string;
  empty: () => T;
  /** Returns null for data that is not this document. */
  parse: (raw: unknown) => T | null;
  legacy?: LegacySource<T>;
}

export type SyncStatus = 'loading' | 'ready' | 'error';

export interface SyncedDoc<T> {
  get(): T;
  /** The last load or save problem, or ''. */
  error(): string;
  update(change: (current: T) => T): void;
  use(): T;
  /** 'error' only until the first load works; after that, save problems are in error(). */
  useStatus(): SyncStatus;
}
