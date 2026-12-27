// Everything that moves the growth line, from what is already saved: education, roles, the entries in
// Experience, and your active days. Nothing is estimated, and nothing ever takes these points away.

import type { Days } from '../../activity/model/merge.ts';
import { WIN_KIND } from '../../tracker/model/lanes.ts';
import type { Accomplishment, Role, WinKind } from '../../tracker/model/journalTypes.ts';

export type StepKind = 'education' | 'role' | WinKind | 'study';

export interface Step {
  id: string;
  /** "YYYY-MM-DD". */
  on: string;
  /** False when only the year is known, so the place inside the year is not real. */
  exact: boolean;
  kind: StepKind;
  title: string;
  /** Where, or the number that proves it. */
  detail: string;
  points: number;
  /** The points in words: "Work 10, has a number 5". */
  why: string;
  /** Set when it can be edited here. */
  entryId?: string;
}

export const POINTS: Record<StepKind, number> = { education: 30, role: 20, promotion: 40, award: 20, bonus: 20, certification: 15, work: 10, study: 1 };
export const EXTRA = { metric: 5, strongest: 5 };
/** An active day counts one point, and no month counts for more than this. */
export const STUDY_CAP = 15;

export interface JourneyInput {
  roles: Role[];
  accomplishments: Accomplishment[];
  education: string[];
  days: Days;
  today: string;
}

export const iso = (year: number, month: number, day = 1) => `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
const sameCompany = (a: Role, b: Role) => a.company.trim().toLowerCase() === b.company.trim().toLowerCase();
/** A new title at the same company is a promotion. When you also logged the promotion, that entry stands for both. */
const isStepUp = (r: Role, roles: Role[]) => roles.some((x) => x !== r && sameCompany(x, r) && x.start < r.start);
const promotionIn = (year: number, all: Accomplishment[]) => all.find((a) => a.kind === 'promotion' && a.year === year);

export function roleSteps({ roles, accomplishments, today }: JourneyInput): Step[] {
  return roles
    .filter((r) => /^\d{4}-\d{2}$/.test(r.start) && r.start <= today.slice(0, 7))
    .filter((r) => !(isStepUp(r, roles) && promotionIn(Number(r.start.slice(0, 4)), accomplishments)))
    .map((r) => {
      const kind = isStepUp(r, roles) ? 'promotion' : 'role';
      return { id: `role-${r.id}`, on: `${r.start}-01`, exact: true, kind, title: r.title, detail: r.company, points: POINTS[kind], why: `${kind === 'role' ? 'New role' : 'Promotion'} ${POINTS[kind]}` };
    });
}

/** The months an entry could have happened in: its year, inside its role, and not in the future. */
function possibleMonths(a: Accomplishment, role: Role | undefined, today: string): number[] {
  const all = Array.from({ length: 12 }, (_, i) => i + 1).filter((m) => iso(a.year, m) <= today);
  const inRole = all.filter((m) => !role || (iso(a.year, m).slice(0, 7) >= role.start && (!role.end || iso(a.year, m).slice(0, 7) <= role.end)));
  return inRole.length ? inRole : all;
}

export function entrySteps({ roles, accomplishments, today }: JourneyInput): Step[] {
  const undated = new Map<string, Accomplishment[]>();
  for (const a of accomplishments) if (!a.month) undated.set(`${a.year}/${a.roleId}`, [...(undated.get(`${a.year}/${a.roleId}`) ?? []), a]);
  return accomplishments.flatMap((a) => {
    const role = roles.find((r) => r.id === a.roleId);
    const stepUp = a.kind === 'promotion' && !a.month ? roles.find((r) => isStepUp(r, roles) && r.start.startsWith(String(a.year))) : undefined;
    const months = possibleMonths(a, role, today);
    if (!months.length) return [];
    // Without a month, entries of one year are spread evenly over it rather than stacked on one day.
    const peers = undated.get(`${a.year}/${a.roleId}`) ?? [];
    const spread = months[Math.floor(((peers.indexOf(a) + 0.5) / Math.max(1, peers.length)) * months.length)];
    const on = stepUp ? `${stepUp.start}-01` : iso(a.year, a.month ?? spread);
    const parts: [string, number][] = [[WIN_KIND[a.kind], POINTS[a.kind]], ...(a.metric ? [['has a number', EXTRA.metric] as [string, number]] : []), ...(a.strongest ? [['one of your strongest', EXTRA.strongest] as [string, number]] : [])];
    return on > today ? [] : [{ id: a.id, entryId: a.id, on, exact: !!a.month || !!stepUp, kind: a.kind, title: a.title, detail: a.metric || a.result || role?.company || '', points: parts.reduce((n, [, p]) => n + p, 0), why: parts.map(([w, p]) => `${w} ${p}`).join(', ') }];
  });
}
