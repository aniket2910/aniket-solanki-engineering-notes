// App state other than the tracker, kept in Postgres so the web and desktop apps show the same:
// DSA revision progress (heatmap, spaced repetition, drafts) and the system-design boards, drill and
// playbook ticks. One row per key, each a jsonb document with a revision, like the tracker.
//
// GET  /api/state/<key>                 → { data, rev }   (data is null and rev 0 before the first save)
// PUT  /api/state/<key> { baseRev, data } → 200 { data, rev }, or 409 { data, rev } when it moved on.

import type { IncomingMessage, ServerResponse } from 'node:http';
import { pool, retrying } from './db.ts';
import { isTrusted, readBody, send, type Next } from './http.ts';

const PREFIX = '/api/state/';
const KEY = /^[a-z0-9][a-z0-9:._-]{0,63}$/;

const SCHEMA = `
  create table if not exists app_state (
    key text primary key,
    rev integer not null,
    data jsonb not null,
    updated_at timestamptz not null default now()
  )`;

export interface StateStore {
  read(key: string): Promise<{ data: unknown; rev: number }>;
  /** Stores `data` as revision baseRev + 1 only if the stored revision is still `baseRev`. */
  write(key: string, data: unknown, baseRev: number): Promise<boolean>;
}

export async function pgState(): Promise<StateStore> {
  const db = pool();
  await db.query(SCHEMA);
  return {
    async read(key) {
      const { rows } = await db.query<{ data: unknown; rev: number }>('select data, rev from app_state where key = $1', [key]);
      return rows[0] ?? { data: null, rev: 0 };
    },
    async write(key, data, baseRev) {
      const { rowCount } = await db.query(
        `insert into app_state (key, rev, data) values ($1, $3 + 1, $2)
         on conflict (key) do update set rev = excluded.rev, data = excluded.data, updated_at = now()
         where app_state.rev = $3`,
        [key, JSON.stringify(data), baseRev],
      );
      return rowCount === 1;
    },
  };
}

export const stateStore = retrying(pgState);

export function stateHandler(store: () => Promise<StateStore> = stateStore) {
  return async (req: IncomingMessage, res: ServerResponse, next: Next) => {
    const path = (req.url ?? '').split('?')[0];
    if (!path.startsWith(PREFIX)) return next();
    const key = decodeURIComponent(path.slice(PREFIX.length));
    if (!KEY.test(key)) return send(res, 404, { error: 'Unknown state key' });
    if (!isTrusted(req)) return send(res, 403, { error: 'Local only' });
    try {
      const db = await store();
      if (req.method === 'GET') return send(res, 200, await db.read(key));
      if (req.method !== 'PUT') return send(res, 405, { error: 'Method not allowed' });
      const body = JSON.parse(await readBody(req)) as { baseRev?: unknown; data?: unknown };
      if (typeof body.baseRev !== 'number' || body.data === undefined || body.data === null) return send(res, 400, { error: 'Expected { baseRev, data }' });
      if (await db.write(key, body.data, body.baseRev)) return send(res, 200, { data: body.data, rev: body.baseRev + 1 });
      send(res, 409, { error: 'Changed elsewhere', ...(await db.read(key)) });
    } catch (err) {
      send(res, 500, { error: err instanceof Error ? err.message : 'Failed' });
    }
  };
}
