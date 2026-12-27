// Your activity on other sites, saved in Postgres through the app server, and the sync that fills it.

import { useEffect, useSyncExternalStore } from 'react';
import { syncedDoc } from '../../shared/lib/syncedDoc';
import { addFetched, connect, emptyActivity, parseActivity, syncFailed } from './model/state';
import type { Account, ActivityState, Fetched, Site } from './model/types';

export const activityDoc = syncedDoc<ActivityState>({ key: 'activity', empty: emptyActivity, parse: parseActivity });

const STALE = 3 * 3_600_000;
const RETRY = 10 * 60_000;
const lastTry = new Map<Site, number>();

let busy: Site[] = [];
const listeners = new Set<() => void>();
const setBusy = (next: Site[]) => {
  busy = next;
  listeners.forEach((l) => l());
};
/** The sites being read right now. */
export const useBusy = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => busy);

async function read(site: Site, user: string, since?: number): Promise<Fetched> {
  const res = await fetch('api/activity', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site, user, since }) });
  const body = (await res.json().catch(() => ({ error: 'The app server did not answer.' }))) as Fetched & { error?: string };
  if (!res.ok || body.error) throw new Error(body.error ?? 'The activity could not be read.');
  return body;
}

async function during<T>(site: Site, job: () => Promise<T>): Promise<T> {
  lastTry.set(site, Date.now());
  setBusy([...busy, site]);
  try {
    return await job();
  } finally {
    setBusy(busy.filter((s) => s !== site));
  }
}

const reason = (err: unknown) => (err instanceof Error ? err.message : 'The activity could not be read.');

/** Reads an account before saving it, so a wrong username is never stored. Throws the reason. */
export const addAccount = (site: Site, user: string) =>
  during(site, async () => {
    const got = await read(site, user);
    activityDoc.update((s) => addFetched(site, user, got, new Date().toISOString())(connect(site, user)(s)));
  });

/** From the year of the last sync on: earlier years are saved already. */
export async function sync({ site, user, syncedAt }: Account) {
  if (busy.includes(site)) return;
  await during(site, async () => {
    try {
      const got = await read(site, user, syncedAt ? Number(syncedAt.slice(0, 4)) : undefined);
      activityDoc.update(addFetched(site, user, got, new Date().toISOString()));
    } catch (err) {
      activityDoc.update(syncFailed(site, reason(err)));
    }
  });
}

/** Keeps connected accounts fresh while a page that shows them is open. */
export function useActivity(): ActivityState {
  const state = activityDoc.use();
  const ready = activityDoc.useStatus() === 'ready';
  useEffect(() => {
    if (!ready) return;
    for (const a of state.accounts) if (Date.now() - Date.parse(a.syncedAt ?? '1970-01-01') > STALE && Date.now() - (lastTry.get(a.site) ?? 0) > RETRY) void sync(a);
  }, [ready, state.accounts]);
  return state;
}
