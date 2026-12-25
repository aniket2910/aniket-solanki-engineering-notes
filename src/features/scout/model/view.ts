// Which leads to show, in what order, and under which headings.

import { AGE_HEADING, ageOf, daysOld } from './age.ts';
import type { Assessed } from './assess.ts';
import { skillKey } from './skills.ts';
import type { CompanyType } from './types.ts';

export type Bucket = 'match' | 'skills' | 'saved' | 'closed' | 'hidden';
export type GroupBy = 'age' | 'type' | 'location' | 'fit';
export type SortBy = 'best' | 'pay' | 'rating' | 'newest';

export interface LeadFilter {
  bucket: Bucket;
  type: string;
  location: string;
  skill: string;
  culture: string;
  minPay: string;
  minRating: string;
  /** Posted within this many days, or all. */
  posted: string;
  /** all, new (since the last run) or pay (the stated pay changed). */
  change: string;
  groupBy: GroupBy;
  sortBy: SortBy;
}

export const emptyLeadFilter = (): LeadFilter => ({ bucket: 'match', type: 'all', location: 'all', skill: 'all', culture: 'all', minPay: 'all', minRating: 'all', change: 'all', posted: 'all', groupBy: 'age', sortBy: 'newest' });

export const TYPE_LABEL: Record<CompanyType, string> = { product: 'Product company', gcc: 'Global capability centre', service: 'Service company' };
export const TYPE_HEADING: Record<string, string> = { product: 'Product companies', gcc: 'Global capability centres (GCC)', service: 'Service companies', unknown: 'Company type not known' };
const FIT_HEADING: Record<string, string> = { strong: 'Strong fit', borderline: 'Borderline fit', below: 'Below the bar', unknown: 'Not enough known yet' };
const FIT_RANK: Record<string, number> = { strong: 0, borderline: 1, unknown: 2, below: 3 };

export const bucketOf = (a: Assessed): Bucket => (a.lead.status !== 'new' ? a.lead.status : a.lead.closedOn ? 'closed' : a.matches ? 'match' : 'skills');

/** "Bengaluru, Karnataka, India" and "Bengaluru (hybrid)" are one place. */
export function cityOf(a: Pick<Assessed, 'lead'>): string {
  if (a.lead.workMode === 'remote') return 'Remote';
  const first = a.lead.location.replace(/\(.*?\)/g, '').split(/[,/|;]/)[0].trim();
  return first || 'Location not known';
}

const topPay = (a: Assessed) => a.lead.salaryMax ?? a.lead.salaryMin ?? 0;
const desc = (f: (a: Assessed) => number) => (a: Assessed, b: Assessed) => f(b) - f(a);
const fitRank = (a: Assessed) => FIT_RANK[a.fit ?? 'unknown'];
const steady = (a: Assessed) => (a.lead.stability === 'steady' ? 1 : a.lead.stability === 'watch' ? -1 : 0);

/** How much of what the job asks for you already know; more named skills break a tie. */
const known = (a: Assessed) => a.have.length / Math.max(3, a.have.length + a.missing.length);

const SORTS: Record<SortBy, (a: Assessed, b: Assessed) => number> = {
  best: (a, b) => fitRank(a) - fitRank(b) || desc(topPay)(a, b) || desc(steady)(a, b) || desc((x) => x.lead.rating ?? 0)(a, b) || desc(known)(a, b) || (b.lead.postedOn ?? '').localeCompare(a.lead.postedOn ?? ''),
  pay: desc(topPay),
  rating: desc((a) => a.lead.rating ?? 0),
  // By the day it was posted, not the day it was found. No date goes last.
  newest: (a, b) => (b.lead.postedOn ?? '').localeCompare(a.lead.postedOn ?? '') || SORTS.best(a, b),
};

export function filterLeads(all: Assessed[], f: LeadFilter): Assessed[] {
  const is = (want: string, got: string | undefined) => want === 'all' || want === (got ?? 'unknown');
  return all
    .filter(
      (a) =>
        bucketOf(a) === f.bucket &&
        (f.change === 'all' || (f.change === 'new' ? a.isNew : !!a.lead.payWas)) &&
        (f.posted === 'all' || (daysOld(a.lead) ?? Infinity) <= Number(f.posted)) &&
        is(f.type, a.lead.companyType) &&
        is(f.location, cityOf(a)) &&
        (f.skill === 'all' || a.lead.stack.some((s) => skillKey(s) === f.skill)) &&
        (f.culture === 'all' || a.lead.cultureMet.includes(f.culture)) &&
        (f.minPay === 'all' || topPay(a) >= Number(f.minPay)) &&
        (f.minRating === 'all' || (a.lead.rating ?? 0) >= Number(f.minRating)),
    )
    .sort(SORTS[f.sortBy]);
}

/** The filtered leads under headings, in a fixed order for age, company type and fit, biggest place first. */
export function groupLeads(rows: Assessed[], by: GroupBy): { key: string; title: string; rows: Assessed[] }[] {
  const keyOf = (a: Assessed) => (by === 'age' ? ageOf(a.lead) : by === 'type' ? (a.lead.companyType ?? 'unknown') : by === 'fit' ? (a.fit ?? 'unknown') : cityOf(a));
  const groups = new Map<string, Assessed[]>();
  for (const a of rows) groups.set(keyOf(a), [...(groups.get(keyOf(a)) ?? []), a]);
  const heading: Record<string, string> | null = by === 'age' ? AGE_HEADING : by === 'type' ? TYPE_HEADING : by === 'fit' ? FIT_HEADING : null;
  const order = heading ? Object.keys(heading) : [...groups.keys()].sort((a, b) => groups.get(b)!.length - groups.get(a)!.length);
  return order.flatMap((key) => (groups.has(key) ? [{ key, title: heading?.[key] ?? key, rows: groups.get(key)! }] : []));
}

/** How many leads each value of a filter would show, for its dropdown; most common first. */
export function tally(rows: Assessed[], values: (a: Assessed) => string[]): [string, number][] {
  const n = new Map<string, number>();
  for (const a of rows) for (const v of new Set(values(a))) n.set(v, (n.get(v) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
