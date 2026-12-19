// The one interface the UI saves through. With the local API (npm run dev / preview) data goes to
// data/tracker.json; on a static build with no API, it stays in this browser.

import { safeStorage } from '../../../shared/lib/safeStorage';
import { emptyTracker } from '../model/empty';
import { parseTracker } from '../model/validate';
import type { TrackerData } from '../model/types';

export interface TrackerStore {
  kind: 'file' | 'browser';
  /** Where the data lives, for Settings. */
  where: string;
  load(): Promise<TrackerData>;
  /** Saves and returns the stored document (with its new revision). Throws ConflictError when it changed elsewhere. */
  save(data: TrackerData): Promise<TrackerData>;
}

export class ConflictError extends Error {
  constructor(readonly latest: TrackerData) {
    super('The tracker changed in another tab or window.');
  }
}

const API = 'api/tracker';
type Reply = { data?: unknown; error?: string; where?: string };

async function call(init?: RequestInit): Promise<{ status: number; body: Reply }> {
  const res = await fetch(API, { ...init, headers: { 'Content-Type': 'application/json' } });
  if (!(res.headers.get('content-type') ?? '').includes('application/json')) throw new Error('No tracker API here');
  return { status: res.status, body: (await res.json()) as Reply };
}

function fileStore(where: string): TrackerStore {
  return {
    kind: 'file',
    where,
    load: async () => parseTracker((await call()).body.data) ?? emptyTracker(),
    async save(data) {
      const { status, body } = await call({ method: 'PUT', body: JSON.stringify({ baseRev: data.rev, data }) });
      const stored = parseTracker(body.data);
      if (status === 409 && stored) throw new ConflictError(stored);
      if (status !== 200 || !stored) throw new Error(body.error ?? `Save failed (${status})`);
      return stored;
    },
  };
}

const KEY = 'en:tracker';

function browserStore(): TrackerStore {
  const read = () => {
    try {
      return parseTracker(JSON.parse(safeStorage.get(KEY) ?? 'null')) ?? emptyTracker();
    } catch {
      return emptyTracker();
    }
  };
  return {
    kind: 'browser',
    where: 'this browser (localStorage)',
    load: async () => read(),
    async save(data) {
      const current = read();
      if (current.rev !== data.rev) throw new ConflictError(current);
      const next = { ...data, rev: data.rev + 1 };
      safeStorage.set(KEY, JSON.stringify(next));
      return next;
    },
  };
}

/** Uses the local API when it answers, otherwise the browser. */
export async function connect(): Promise<{ store: TrackerStore; data: TrackerData }> {
  try {
    const { status, body } = await call();
    const data = parseTracker(body.data);
    if (status === 200 && data) return { store: fileStore(body.where ?? 'data/tracker.json'), data };
  } catch {
    /* no API: a static build */
  }
  const store = browserStore();
  return { store, data: await store.load() };
}
