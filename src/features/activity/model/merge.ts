// One record a day from everywhere: the sites you connected and what you did in this app.

import type { DayLog } from '../../dsa/progress/types.ts';
import { SITE, SITES } from './sites.ts';
import type { ActivityState, Site } from './types.ts';

export interface Day {
  /** What was done, by place. "app" is revision and solving here. */
  counts: Partial<Record<Site | 'app', number>>;
  /** The size of the day, in units: see UNITS. */
  units: number;
}
export type Days = Record<string, Day>;

/** What one of each is worth. Solving a problem here counts for more than opening a page. */
export const UNITS = { site: 1, solve: 2, review: 1, read: 0.5 };

export function mergeDays(log: Record<string, DayLog>, sites: ActivityState['days'], today: string): Days {
  const out: Days = {};
  const add = (day: string, place: Site | 'app', n: number, units: number) => {
    if (!(n > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today) return;
    const d = (out[day] ??= { counts: {}, units: 0 });
    d.counts[place] = (d.counts[place] ?? 0) + n;
    d.units += units;
  };
  for (const [day, l] of Object.entries(log)) {
    const [solve, review, read] = [l.solve ?? 0, l.review ?? 0, l.read ?? 0];
    add(day, 'app', solve + review + read, solve * UNITS.solve + review * UNITS.review + read * UNITS.read);
  }
  for (const site of SITES) for (const [day, n] of Object.entries(sites[site] ?? {})) add(day, site, n, n * UNITS.site);
  return out;
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** "3 LeetCode submissions", "2 done in this app". */
export const countText = (place: Site | 'app', n: number) => (place === 'app' ? `${n} done in this app` : `${n} ${SITE[place].label} ${plural(n, SITE[place].count).replace(/^\S+ /, '')}`);

/** In the form the streak counter reads. */
export const activeLog = (days: Days): Record<string, DayLog> => Object.fromEntries(Object.entries(days).map(([d, v]) => [d, { review: v.units }]));
