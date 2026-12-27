// Revision progress (ratings, due days, the heatmap, editor drafts), kept in Postgres through the
// app server so the web and desktop apps share it. One store, many readers. Older progress saved in
// this browser's localStorage is merged in once on first load, then removed.

import { legacyKey, syncedDoc } from '../../../shared/lib/syncedDoc';
import type { DayLog, ItemProgress, ProgressState } from './types';

export const emptyProgress = (): ProgressState => ({ version: 1, items: {}, days: {}, drafts: {} });

export function parseProgress(raw: unknown): ProgressState | null {
  const p = raw as ProgressState | null;
  if (!p || typeof p !== 'object' || p.version !== 1 || typeof p.items !== 'object') return null;
  return { ...emptyProgress(), ...p };
}

const later = (a: ItemProgress, b: ItemProgress) => ((a.lastDay ?? '') >= (b.lastDay ?? '') && a.reviews >= b.reviews ? a : b);

/** Combines two copies: the more-reviewed item wins, solved/peeked stick, day counts take the larger. */
export function mergeProgress(a: ProgressState, b: ProgressState): ProgressState {
  const items: Record<string, ItemProgress> = { ...b.items, ...a.items };
  for (const [id, x] of Object.entries(b.items)) {
    const y = a.items[id];
    if (y) items[id] = { ...later(y, x), solved: y.solved || x.solved, peeked: y.peeked || x.peeked };
  }
  const days: Record<string, DayLog> = { ...b.days, ...a.days };
  for (const [day, log] of Object.entries(b.days)) {
    const mine = a.days[day];
    if (!mine) continue;
    const out: DayLog = { ...log, ...mine };
    for (const k of Object.keys(log) as (keyof DayLog)[]) out[k] = Math.max(mine[k] ?? 0, log[k] ?? 0);
    days[day] = out;
  }
  return { version: 1, items, days, drafts: { ...b.drafts, ...a.drafts } };
}

const doc = syncedDoc<ProgressState>({
  key: 'dsa-progress',
  empty: emptyProgress,
  parse: parseProgress,
  legacy: legacyKey('en:dsa-progress', parseProgress, mergeProgress),
});

export const getProgress = doc.get;

/** Applies a change to the latest progress and saves it. */
export const change = (fn: (s: ProgressState) => ProgressState) => doc.update(fn);

export const useProgress = (): ProgressState => doc.use();

/** Whether the saved progress has loaded yet. */
export const useProgressStatus = doc.useStatus;
