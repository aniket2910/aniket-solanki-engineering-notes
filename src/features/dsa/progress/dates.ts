import type { DayLog } from './types';

/** Local calendar day as YYYY-MM-DD. */
export function today(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return today(new Date(y, m - 1, d + n));
}

export const dayTotal = (log: DayLog | undefined) => (log ? Object.values(log).reduce((a, b) => a + (b ?? 0), 0) : 0);

/** Consecutive active days ending today (or yesterday, so the streak survives until you study today). */
export function streaks(days: Record<string, DayLog>) {
  const active = Object.keys(days).filter((d) => dayTotal(days[d]) > 0).sort();
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of active) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  const set = new Set(active);
  let cursor = set.has(today()) ? today() : addDays(today(), -1);
  let current = 0;
  while (set.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }
  return { current, longest, activeDays: active.length };
}
