// I24: Insights as a written weekly read: where you stand, what keeps coming up in interviews,
// and what to revise next. One per week, kept so you can look back.

import { DECISION } from './offer.ts';
import { isoToday } from './empty.ts';
import { insights } from './insights.ts';
import { practise } from './roundPlan.ts';
import { TOPIC } from './rounds.ts';
import type { Topic } from './roundTypes.ts';
import type { Application, TrackerData } from './types.ts';

export interface WeeklyRead {
  /** The Monday of the week it covers, YYYY-MM-DD. */
  week: string;
  year: number;
  on: string;
  by: string;
  headline: string;
  standing: string;
  patterns: string[];
  next: { topic: Topic; what: string }[];
}

/** The Monday on or before a date. */
export function weekOf(day = isoToday()): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** The numbers the read is written from, as plain lines: the year so far and this week. */
export function readInput(apps: Application[], week = weekOf()): string {
  const r = insights(apps);
  const end = addDays(week, 7);
  const inWeek = (day?: string) => !!day && day >= week && day < end;
  const rounds = apps.flatMap((a) => a.rounds.filter((x) => inWeek(x.on)).map((x) => `${a.company} ${x.kind} round, ${x.outcome}${x.went ? `, felt ${x.went}` : ''}`));
  const offers = apps.filter((a) => a.offer).map((a) => `${a.company} ${DECISION[a.offer!.decision].toLowerCase()}${a.offer!.deadline ? `, reply by ${a.offer!.deadline}` : ''}`);
  const toPractise = practise(apps).slice(0, 5).map((p) => `${p.label} (${p.items.length}): ${p.items.slice(0, 2).map((i) => i.what).join('; ')}`);
  return [
    `Funnel: ${r.funnel.map((f) => `${f.label} ${f.n}`).join(', ')}.`,
    `Ended: ${r.endings.filter((e) => e.n).map((e) => `${e.label} ${e.n}`).join(', ') || 'none'}.${r.endedAt.length ? ` Rejected after interview at: ${r.endedAt.map(([k, n]) => `${k} ${n}`).join(', ')}.` : ''}`,
    offers.length > 0 && `Offers (figures left out): ${offers.join('; ')}.`,
    `Rounds: ${r.rounds.total}, passed ${r.rounds.passed} of ${r.rounds.decided} decided.`,
    `Sources to interviews: ${r.sources.map((s) => `${s.label} ${s.interviewed}/${s.applied}`).join(', ') || 'none yet'}.`,
    `Topics asked (struggled): ${r.topics.map((t) => `${t.label} ${t.asked} (${t.weak})`).join(', ') || 'none logged'}.`,
    toPractise.length > 0 && `From round reviews, to practise: ${toPractise.join(' | ')}.`,
    `This week (from ${week}): ${apps.filter((a) => inWeek(a.appliedOn)).length} applied; rounds: ${rounds.join('; ') || 'none'}.`,
  ]
    .filter(Boolean)
    .join('\n');
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 900) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function asWeeklyRead(v: unknown): WeeklyRead | undefined {
  if (!isObj(v) || !str(v.headline)) return undefined;
  const week = /^\d{4}-\d{2}-\d{2}$/.test(str(v.week, 10)) ? str(v.week, 10) : weekOf();
  return {
    week,
    year: typeof v.year === 'number' ? v.year : Number(week.slice(0, 4)),
    on: str(v.on, 10) || isoToday(),
    by: str(v.by, 80),
    headline: str(v.headline, 200),
    standing: str(v.standing),
    patterns: (Array.isArray(v.patterns) ? v.patterns : []).map((p) => str(p, 300)).filter(Boolean).slice(0, 6),
    next: (Array.isArray(v.next) ? v.next : []).flatMap((n) => (isObj(n) && str(n.what) ? [{ topic: (typeof n.topic === 'string' && n.topic in TOPIC ? n.topic : 'other') as Topic, what: str(n.what, 300) }] : [])).slice(0, 6),
  };
}

/** Saves a read, replacing the one for the same week and year. Newest first. */
export const saveRead = (r: WeeklyRead) => (d: TrackerData): TrackerData => ({
  ...d,
  reads: [r, ...d.reads.filter((x) => !(x.week === r.week && x.year === r.year))].sort((a, b) => b.week.localeCompare(a.week)).slice(0, 104),
});
