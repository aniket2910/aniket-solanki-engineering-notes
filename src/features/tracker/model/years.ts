// Years are never created by hand: each record belongs to the year of its own date, and the
// year switch lists the years that have records (plus this one, so there is always a "now").

import { currentYear } from './empty.ts';
import type { Application, TrackerData } from './types.ts';

/** An application belongs to the year it was applied in, or added in when not applied yet. */
export const appYear = (a: Pick<Application, 'appliedOn' | 'createdAt'>) => Number((a.appliedOn || a.createdAt).slice(0, 4));

/** Every year with an application, a target or an accomplishment, and this year; newest first. */
export function yearsOf(d: TrackerData, now = currentYear()): number[] {
  const all = [now, ...d.applications.map(appYear), ...d.targets.map((t) => t.year), ...d.accomplishments.map((a) => a.year)];
  return [...new Set(all.filter((y) => Number.isFinite(y)))].sort((a, b) => b - a);
}
