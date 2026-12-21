// The one Postgres both the web app and the desktop app keep everything in: the tracker, the AI
// memory vectors and the app state (DSA progress, system-design boards). There is no file fallback,
// so the two apps always read and write the same data.
//
// The address comes from, in order: DATABASE_URL in the environment, DATABASE_URL in the .env file
// (the project's for the web app, Application Support's for the desktop app), then the Postgres
// `docker compose up db` starts on this machine.

import { readFileSync } from 'node:fs';
import pg from 'pg';
import { envFile } from './ai/config.ts';

export const DEFAULT_DATABASE_URL = 'postgres://notes:notes@localhost:5434/notes';

function fromEnvFile(): string | undefined {
  try {
    const m = /^\s*DATABASE_URL\s*=\s*(.*?)\s*$/m.exec(readFileSync(envFile(), 'utf8'));
    return m?.[1].replace(/^(["'])(.*)\1$/, '$2') || undefined;
  } catch {
    return undefined;
  }
}

export const databaseUrl = () => process.env.DATABASE_URL || fromEnvFile() || DEFAULT_DATABASE_URL;

/** Host and database name only, never the password. For Settings and logs. */
export function describe(url: string) {
  try {
    const { host, pathname } = new URL(url);
    return `Postgres ${host}${pathname}`;
  } catch {
    return 'Postgres';
  }
}

let shared: { url: string; pool: pg.Pool } | undefined;

/** One pool per process, shared by the tracker, the vectors and the app state. */
export function pool(): pg.Pool {
  const url = databaseUrl();
  if (shared?.url !== url) {
    void shared?.pool.end().catch(() => undefined);
    const p = new pg.Pool({ connectionString: url, max: 6, connectionTimeoutMillis: 5000 });
    // An idle client dropped by the server (Postgres restarted) must not crash the process.
    p.on('error', () => undefined);
    shared = { url, pool: p };
  }
  return shared.pool;
}

/** A readable message for the usual first-run problem: Postgres is not started. */
export function explain(err: unknown, url = databaseUrl()): Error {
  const msg = err instanceof Error ? err.message : String(err);
  const down = /ECONNREFUSED|ENOTFOUND|timeout|terminat/i.test(msg) || (err as { code?: string })?.code === 'ECONNREFUSED';
  return new Error(down ? `Cannot reach ${describe(url)}. Start it with \`docker compose up -d db\` (or set DATABASE_URL), then reload.` : msg);
}

/**
 * Runs `make` once and keeps the result, but forgets a failure, so when Postgres was not up yet
 * the next request tries again instead of the app staying broken until it is restarted.
 */
export function retrying<T>(make: () => Promise<T>): () => Promise<T> {
  let current: Promise<T> | undefined;
  return () =>
    (current ??= make().catch((err) => {
      current = undefined;
      throw explain(err);
    }));
}

/** Closes the pool, for a clean shutdown (the desktop app on quit). */
export async function closeDb() {
  const p = shared?.pool;
  shared = undefined;
  await p?.end().catch(() => undefined);
}
