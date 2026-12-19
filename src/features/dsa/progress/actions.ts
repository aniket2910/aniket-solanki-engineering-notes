// Every write to revision progress. A rating schedules the next revision (a small spaced-repetition
// loop): "Forgot" comes back tomorrow, "Got it" in a few days, "Easy" much later, and repeats stretch the gap.

import { addDays, today } from './dates';
import { commit, emptyProgress, getProgress } from './store';
import type { ActivityKind, ItemProgress, ProgressState, Rating } from './types';

const blank = (): ItemProgress => ({ reviews: 0, last: null, lastDay: null, dueDay: null, interval: 0, solved: false, peeked: false });

function bump(s: ProgressState, kind: ActivityKind): ProgressState['days'] {
  const d = today();
  const log = s.days[d] ?? {};
  return { ...s.days, [d]: { ...log, [kind]: (log[kind] ?? 0) + 1 } };
}

function updateItem(id: string, change: Partial<ItemProgress>, kind?: ActivityKind) {
  const s = getProgress();
  const items = { ...s.items, [id]: { ...(s.items[id] ?? blank()), ...change } };
  commit({ ...s, items, days: kind ? bump(s, kind) : s.days });
}

export function logActivity(kind: ActivityKind) {
  const s = getProgress();
  commit({ ...s, days: bump(s, kind) });
}

// Opening a page counts once per page per day, so back-and-forth doesn't inflate the heatmap.
const readToday = new Set<string>();
export function logRead(id: string) {
  const key = `${today()}:${id}`;
  if (readToday.has(key)) return;
  readToday.add(key);
  logActivity('read');
}

const NEXT: Record<Rating, (prev: number) => number> = {
  again: () => 1,
  shaky: (prev) => Math.max(1, Math.round(prev * 0.5)),
  good: (prev) => (prev < 3 ? 3 : Math.round(prev * 2)),
  easy: (prev) => (prev < 7 ? 7 : Math.round(prev * 3)),
};

export function rate(id: string, rating: Rating) {
  const cur = getProgress().items[id] ?? blank();
  const interval = NEXT[rating](cur.interval);
  const d = today();
  updateItem(id, { reviews: cur.reviews + 1, last: rating, lastDay: d, interval, dueDay: addDays(d, interval) }, 'review');
}

export function markSolved(id: string) {
  const first = !getProgress().items[id]?.solved;
  updateItem(id, { solved: true }, first ? 'solve' : undefined);
}

export function markPeeked(id: string) {
  const cur = getProgress().items[id];
  if (!cur?.peeked && !cur?.solved) updateItem(id, { peeked: true });
}

export function saveDraft(id: string, code: string) {
  const s = getProgress();
  commit({ ...s, drafts: { ...s.drafts, [id]: code } });
}

export function clearDraft(id: string) {
  const { [id]: _, ...drafts } = getProgress().drafts;
  commit({ ...getProgress(), drafts });
}

export const isDue = (p: ItemProgress | undefined, on = today()) => !!p?.dueDay && p.dueDay <= on;

export const exportProgress = () => JSON.stringify(getProgress(), null, 2);

export function importProgress(json: string): boolean {
  try {
    const parsed = JSON.parse(json) as ProgressState;
    if (parsed.version !== 1 || typeof parsed.items !== 'object') return false;
    commit({ ...emptyProgress(), ...parsed });
    return true;
  } catch {
    return false;
  }
}
