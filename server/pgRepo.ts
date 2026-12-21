// The tracker in Postgres: one row holding the whole document as jsonb, with its revision.
// The revision check is part of the UPDATE, so the web app and the desktop app (two servers on one
// database) cannot overwrite each other: a save based on an old revision is refused.

import type pg from 'pg';
import { emptyTracker } from '../src/features/tracker/model/empty.ts';
import { parseTracker } from '../src/features/tracker/model/validate.ts';
import { databaseUrl, describe, pool as sharedPool } from './db.ts';
import type { TrackerRepo } from './repo.ts';

const SCHEMA = `
  create table if not exists tracker_document (
    id smallint primary key default 1 check (id = 1),
    rev integer not null,
    data jsonb not null,
    updated_at timestamptz not null default now()
  )`;

/** Creates the table if needed and returns the repo. Rejects when the database is unreachable. */
export async function pgRepo(url?: string): Promise<TrackerRepo> {
  const pool: pg.Pool = url ? new (await import('pg')).default.Pool({ connectionString: url, max: 4 }) : sharedPool();
  await pool.query(SCHEMA);
  return {
    where: describe(url ?? databaseUrl()),
    async read() {
      const { rows } = await pool.query<{ data: unknown }>('select data from tracker_document where id = 1');
      return rows[0] ? (parseTracker(rows[0].data) ?? emptyTracker()) : emptyTracker();
    },
    async write(data, baseRev) {
      const { rowCount } = await pool.query(
        `insert into tracker_document (id, rev, data) values (1, $1, $2)
         on conflict (id) do update set rev = excluded.rev, data = excluded.data, updated_at = now()
         where tracker_document.rev = $3`,
        [data.rev, JSON.stringify(data), baseRev],
      );
      return rowCount === 1;
    },
  };
}
