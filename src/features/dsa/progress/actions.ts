// Every write to revision progress. A rating schedules the next revision (a small spaced-repetition
// loop): "Blank" comes back tomorrow, "Got this" in a few days, "Can teach it" much later, and repeats stretch the gap.

import { addDays, today } from './dates';
import { change, getProgress, parseProgress } from './store';
import type { ActivityKind, ItemProgress, ProgressState, Rating } from './types';

const blank = (): ItemProgress => ({ reviews: 0, last: null, lastDay: null, dueDay: null, interval: 0, solved: false, peeked: false });

function bump(s: ProgressState, kind: ActivityKind): ProgressState['days'] {
  const d = today();
  const log = s.days[d] ?? {};
  return { ...s.days, [d]: { ...log, [kind]: (log[kind] ?? 0) + 1 } };
}

/** `patch` sees the item as stored when the change is applied, so a replay after a conflict stays right. */
function updateItem(id: string, patch: (cur: ItemProgress) => Partial<ItemProgress> | null, kind?: (cur: ItemProgress) => ActivityKind | undefined) {
  change((s) => {
    const cur = s.items[id] ?? blank();
    const p = patch(cur);
    if (!p) return s;
    const k = kind?.(cur);
    return { ...s, items: { ...s.items, [id]: { ...cur, ...p } }, days: k ? bump(s, k) : s.days };
  });
}

export function logActivity(kind: ActivityKind) {
  change((s) => ({ ...s, days: bump(s, kind) }));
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
  const d = today();
  updateItem(
    id,
    (cur) => {
      const interval = NEXT[rating](cur.interval);
      return { reviews: cur.reviews + 1, last: rating, lastDay: d, interval, dueDay: addDays(d, interval) };
    },
    () => 'review',
  );
}

export function markSolved(id: string) {
  updateItem(id, () => ({ solved: true }), (cur) => (cur.solved ? undefined : 'solve'));
}

export function markPeeked(id: string) {
  updateItem(id, (cur) => (cur.peeked || cur.solved ? null : { peeked: true }));
}

export function saveDraft(id: string, code: string) {
  change((s) => ({ ...s, drafts: { ...s.drafts, [id]: code } }));
}

export function clearDraft(id: string) {
  change((s) => {
    const { [id]: _, ...drafts } = s.drafts;
    return { ...s, drafts };
  });
}

/** Code written in a timed test is kept under "test:<test>:<problem>", for the latest tests only. */
export const testDraft = (test: string, problem: string) => `test:${test}:${problem}`;

export function keepTestDrafts(tests: string[]) {
  const stale = (id: string) => id.startsWith('test:') && !tests.includes(id.split(':')[1]);
  change((s) => (Object.keys(s.drafts).some(stale) ? { ...s, drafts: Object.fromEntries(Object.entries(s.drafts).filter(([id]) => !stale(id))) } : s));
}

export const isDue = (p: ItemProgress | undefined, on = today()) => !!p?.dueDay && p.dueDay <= on;

export const exportProgress = () => JSON.stringify(getProgress(), null, 2);

export function importProgress(json: string): boolean {
  try {
    const parsed = parseProgress(JSON.parse(json));
    if (!parsed) return false;
    change(() => parsed);
    return true;
  } catch {
    return false;
  }
}
