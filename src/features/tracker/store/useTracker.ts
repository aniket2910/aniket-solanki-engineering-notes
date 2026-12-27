// One tracker store for the whole app. Edits apply at once (optimistic) and are saved in the
// background, one save at a time, always sending the latest document. When the window comes back
// into focus it checks Postgres for a newer revision (saved by the other app or another tab), so
// switching between the web and desktop apps shows the latest data instead of a stale copy.

import { useEffect, useSyncExternalStore } from 'react';
import { emptyHistory, record, type History } from '../model/history';
import type { TrackerData } from '../model/types';
import { ConflictError, connect, type TrackerStore } from './backends';
import { initialState, type TrackerState } from './state';

export type { TrackerState };

let state = initialState();
let store: TrackerStore | null = null;
let booting: Promise<void> | null = null;
let dirty = false;
let inFlight = false;
const listeners = new Set<() => void>();

function set(patch: Partial<TrackerState>) {
  state = { ...state, ...patch };
  listeners.forEach((notify) => notify());
}

function boot() {
  booting ??= connect()
    .then(({ store: s, data }) => {
      store = s;
      set({ phase: 'ready', data, kind: s.kind, where: s.where });
    })
    .catch((err: unknown) => {
      booting = null; // try again on the next focus
      set({ phase: 'error', message: err instanceof Error ? err.message : 'Could not load the tracker' });
    });
  return booting;
}

/** On focus: retry a failed load, or adopt a newer revision when nothing local is waiting to save. */
async function refresh() {
  if (state.phase === 'error') return void boot();
  if (!store || dirty || inFlight) return;
  try {
    const latest = await store.load();
    if (latest.rev > state.data.rev && !dirty && !inFlight) set({ data: latest, history: emptyHistory(), notice: null }); // undoing past it would drop the other app's work
  } catch {
    /* offline for a moment: the next save or focus tries again */
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('focus', () => void refresh());
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void refresh());
}

async function flush() {
  if (!store || inFlight || !dirty) return;
  inFlight = true;
  dirty = false;
  set({ saving: true });
  try {
    const sent = state.data;
    const saved = await store.save(sent);
    // Keep edits made while this save was in flight; only adopt the new revision.
    set({ data: state.data === sent ? saved : { ...state.data, rev: saved.rev }, message: '' });
  } catch (err) {
    if (err instanceof ConflictError) {
      dirty = false;
      set({ data: err.latest, history: emptyHistory(), notice: null, message: 'The tracker changed in another tab or app, so it was reloaded. Your last change was not saved.' });
    } else {
      dirty = true;
      set({ message: err instanceof Error ? err.message : 'Save failed' });
    }
  } finally {
    inFlight = false;
    set({ saving: false });
    if (dirty) void flush();
  }
}

function commit(patch: Partial<TrackerState>) {
  set(patch);
  dirty = true;
  void flush();
}

/** Applies a change from model/edits.ts and saves it. With a `label`, like "Deleted X", a message offers to undo it. */
export function apply(edit: (d: TrackerData) => TrackerData, label = '') {
  commit({ data: edit(state.data), history: record(state.history, state.data, label), notice: label ? { text: label, action: 'undo' } : null });
}

/** Puts back an earlier or later document (store/undo.ts). */
export const restore = (data: TrackerData, history: History, notice: TrackerState['notice']) => commit({ data, history, notice, restores: state.restores + 1 });

/** Replaces everything (import). Keeps the stored revision so the save is accepted. */
export function replaceAll(next: TrackerData) {
  apply(() => ({ ...next, rev: state.data.rev }), 'Replaced everything with a backup');
}

export const dismissMessage = () => set({ message: '' });
export const dismissNotice = () => set({ notice: null });
export const getTracker = () => state;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTracker(): TrackerState {
  useEffect(() => {
    void boot();
  }, []);
  return useSyncExternalStore(subscribe, getTracker);
}
