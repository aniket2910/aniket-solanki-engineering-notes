// The one interface the UI saves through: the local server's /api/tracker, which keeps the tracker
// in Postgres. The web app and the desktop app talk to the same database, so they show the same data.

import { emptyTracker } from '../model/empty';
import { parseTracker } from '../model/validate';
import type { TrackerData } from '../model/types';

export interface TrackerStore {
  kind: 'postgres';
  /** Where the data lives, for Settings, for example "Postgres localhost:5434/notes". */
  where: string;
  load(): Promise<TrackerData>;
  /** Saves and returns the stored document (with its new revision). Throws ConflictError when it changed elsewhere. */
  save(data: TrackerData): Promise<TrackerData>;
}

export class ConflictError extends Error {
  constructor(readonly latest: TrackerData) {
    super('The tracker changed in another tab or app.');
  }
}

const API = 'api/tracker';
type Reply = { data?: unknown; error?: string; where?: string };

async function call(init?: RequestInit): Promise<{ status: number; body: Reply }> {
  const res = await fetch(API, { ...init, headers: { 'Content-Type': 'application/json' } });
  if (!(res.headers.get('content-type') ?? '').includes('application/json')) {
    throw new Error('The tracker needs the app server (npm run dev, npm start or the desktop app). A static build has no database.');
  }
  return { status: res.status, body: (await res.json()) as Reply };
}

function pgStore(where: string): TrackerStore {
  return {
    kind: 'postgres',
    where,
    async load() {
      const { status, body } = await call();
      const data = parseTracker(body.data);
      if (status !== 200 || !data) throw new Error(body.error ?? `Load failed (${status})`);
      return data;
    },
    async save(data) {
      const { status, body } = await call({ method: 'PUT', body: JSON.stringify({ baseRev: data.rev, data }) });
      const stored = parseTracker(body.data);
      if (status === 409 && stored) throw new ConflictError(stored);
      if (status !== 200 || !stored) throw new Error(body.error ?? `Save failed (${status})`);
      return stored;
    },
  };
}

/** Loads the tracker from the server. Rejects with the server's reason (often: Postgres is not running). */
export async function connect(): Promise<{ store: TrackerStore; data: TrackerData }> {
  const { status, body } = await call();
  const data = parseTracker(body.data);
  if (status !== 200 || !data) throw new Error(body.error ?? `The tracker could not load (${status})`);
  return { store: pgStore(body.where ?? 'Postgres'), data: data ?? emptyTracker() };
}
