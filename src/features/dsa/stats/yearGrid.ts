// A year of activity as 53 week-columns of 7 days, like a contribution graph.

import { addDays, dayTotal, today } from '../progress/dates';
import type { DayLog } from '../progress/types';

const WEEKS = 53;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const LEVEL_CLASS = ['bg-fill-strong', 'bg-accent/25', 'bg-accent/45', 'bg-accent/70', 'bg-accent'];

export function level(n: number): number {
  if (n === 0) return 0;
  if (n < 3) return 1;
  if (n < 6) return 2;
  return n < 10 ? 3 : 4;
}

export function describe(day: string, log: DayLog | undefined): string {
  if (!dayTotal(log)) return `${day}: no activity`;
  const parts = [
    log?.review && `${log.review} revised`,
    log?.solve && `${log.solve} solved`,
    log?.run && `${log.run} runs`,
    log?.read && `${log.read} read`,
  ].filter(Boolean);
  return `${day}: ${parts.join(', ')}`;
}

/** Columns of ISO days ending this week (Sunday on top), month labels, and the year's total. */
export function buildYear(days: Record<string, DayLog>) {
  const end = today();
  const start = addDays(end, -(WEEKS - 1) * 7 - new Date().getDay());
  const cols = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  const months = cols.map((col, i) => {
    const m = Number(col[0].slice(5, 7)) - 1;
    const prev = i > 0 ? Number(cols[i - 1][0].slice(5, 7)) - 1 : -1;
    return m !== prev ? MONTHS[m] : '';
  });
  // A month that only shows a sliver at the left edge would print its label on top of the next one.
  if (months.slice(1, 3).some(Boolean)) months[0] = '';
  const total = Object.entries(days)
    .filter(([d]) => d >= start)
    .reduce((a, [, l]) => a + dayTotal(l), 0);
  return { cols, months, total, end };
}
