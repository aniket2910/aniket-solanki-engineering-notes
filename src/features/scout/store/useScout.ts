// The scout's saved leads (Postgres, shared by the web and desktop apps) and the run going on in the
// server. While a run is on, it is asked for every few seconds and each part is saved as it lands.

import { useEffect, useSyncExternalStore } from 'react';
import { syncedDoc } from '../../../shared/lib/syncedDoc';
import type { Board } from '../model/boards';
import { mergeRun } from '../model/merge';
import { emptyScout, parseScout } from '../model/parse';
import type { ScoutDoc, ScoutRun } from '../model/types';

export const scoutDoc = syncedDoc<ScoutDoc>({ key: 'job-scout', empty: emptyScout, parse: parseScout });

type RunState = { run: ScoutRun | null; error: string };

const EVERY_MS = 3000;
let state: RunState = { run: null, error: '' };
let timer: ReturnType<typeof setTimeout> | undefined;
let savedPart = '';
const listeners = new Set<() => void>();

function set(patch: Partial<RunState>) {
  state = { ...state, ...patch };
  listeners.forEach((n) => n());
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/ai/scout${path}`, { ...init, headers: { 'Content-Type': 'application/json' } });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? `Job Scout failed (${res.status}).`);
  return body;
}

const call = async (path = '', init?: RequestInit) => (await request<{ run?: ScoutRun | null }>(path, init)).run ?? null;

/** The company board behind a careers link, checked by reading it. */
export const findBoard = (url: string) => request<{ board: Board; jobs: number }>('/board', { method: 'POST', body: JSON.stringify({ url: /^https?:/.test(url.trim()) ? url.trim() : `https://${url.trim()}` }) });

/** Saves what is new since the last look. Once a run's note is stored in full, it is left alone. */
function take(run: ScoutRun | null) {
  set({ run });
  if (!run) return;
  const part = `${run.id}:${run.rev}`;
  const stored = scoutDoc.get().runs.find((r) => r.id === run.id);
  const news = run.finishedAt ? !stored || stored.rev < run.rev : run.leads.length > 0;
  if (news && part !== savedPart) {
    savedPart = part;
    scoutDoc.update(mergeRun(run));
  }
  clearTimeout(timer);
  if (!run.finishedAt) timer = setTimeout(() => void look(), EVERY_MS);
}

async function look() {
  try {
    take(await call());
  } catch (err) {
    clearTimeout(timer);
    // The server may be restarting: keep asking while a run was on.
    if (state.run && !state.run.finishedAt) timer = setTimeout(() => void look(), EVERY_MS * 2);
    else set({ error: err instanceof Error ? err.message : '' });
  }
}

const act = async (job: () => Promise<ScoutRun | null>) => {
  set({ error: '' });
  try {
    take(await job());
  } catch (err) {
    set({ error: err instanceof Error ? err.message : 'Job Scout failed.' });
  }
};

export const startScout = (input: Record<string, unknown>) => act(() => call('', { method: 'POST', body: JSON.stringify({ input }) }));
export const stopScout = () => act(() => call('/stop', { method: 'POST', body: '{}' }));

const subscribe = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));

/** The current run. Waits for the saved leads first, so a finished run is not saved twice. */
export function useScoutRun(ready: boolean): RunState & { running: boolean } {
  const s = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    if (ready) void look();
  }, [ready]);
  return { ...s, running: !!s.run && !s.run.finishedAt };
}
