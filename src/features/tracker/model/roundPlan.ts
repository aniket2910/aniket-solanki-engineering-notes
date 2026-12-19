// Rounds in sequence: the next one from the company's expected process (I15), what a review is
// asked to look at (I14), and the learnings from every review, rolled up by topic.

import type { PrepRound } from './aiTypes.ts';
import { blankRound, isoToday } from './empty.ts';
import { ROUND_KIND, TOPIC } from './rounds.ts';
import type { Round, RoundKind, Topic } from './roundTypes.ts';
import type { Application } from './types.ts';

/** How long it ran, as a phrase: "55 min, 10 over the planned 45". */
export function duration(minutes?: number, planned?: number): string {
  if (!minutes) return planned ? `planned ${planned} min` : '';
  if (!planned || planned === minutes) return `${minutes} min`;
  return `${minutes} min, ${Math.abs(minutes - planned)} ${minutes > planned ? 'over' : 'under'} the planned ${planned}`;
}

const BY_TOPIC: Record<Topic, RoundKind> = { dsa: 'dsa', 'system-design': 'system-design', javascript: 'frontend', react: 'frontend', frontend: 'frontend', node: 'other', behavioural: 'behavioural', other: 'other' };

/** The kind of round a step of the expected process most likely is. */
export function kindOf(p: PrepRound): RoundKind {
  const n = p.name.toLowerCase();
  if (/recruit|\bhr\b|screen|phone/.test(n)) return 'screen';
  if (/hiring manager|\bhm\b|manager/.test(n)) return 'hiring-manager';
  if (/take.?home|assignment/.test(n)) return 'take-home';
  if (/machine coding|frontend|ui/.test(n)) return 'frontend';
  if (/system design|design/.test(n)) return 'system-design';
  if (/behaviou?r|culture|values|bar raiser/.test(n)) return 'behavioural';
  return BY_TOPIC[p.topic];
}

/** The round after the ones logged, from the process researched for this company, dated today. */
export function nextRound(a: Application, on = isoToday()): Round | undefined {
  const step = a.prep?.rounds[a.rounds.length];
  if (!step) return undefined;
  return { ...blankRound(), kind: kindOf(step), title: step.name, on };
}

/** What the review task sees for one round: your notes on it, answers and timing included. */
export function reviewInput(a: Application, r: Round) {
  return {
    company: a.company,
    role: a.role,
    kind: ROUND_KIND[r.kind],
    title: r.title,
    outcome: r.outcome,
    duration: duration(r.minutes, r.plannedMinutes),
    questions: r.questions.map((q) => ({ text: q.text, topic: q.topic, went: q.went, answer: q.answer })),
    feedback: r.feedback,
    reflection: r.reflection,
  };
}

export interface Practice {
  topic: Topic;
  label: string;
  items: { what: string; company: string; on: string }[];
}

/** Every "revise this" from your round reviews, grouped by topic, most needed first. */
export function practise(apps: Application[]): Practice[] {
  const by = new Map<Topic, Practice>();
  for (const a of apps)
    for (const r of a.rounds)
      for (const x of r.review?.revise ?? []) {
        const p = by.get(x.topic) ?? { topic: x.topic, label: TOPIC[x.topic], items: [] };
        p.items.push({ what: x.what, company: a.company, on: r.on });
        by.set(x.topic, p);
      }
  return [...by.values()].map((p) => ({ ...p, items: p.items.sort((x, y) => y.on.localeCompare(x.on)) })).sort((x, y) => y.items.length - x.items.length);
}

/** Which round "Debrief" opens: the latest one that has happened and has no notes yet, else the next one in the process, else a new one. */
export function toDebrief(a: Application, today = isoToday()): { round: Round; how: 'logged' | 'next' | 'new' } {
  const bare = a.rounds.filter((r) => r.on <= today && !r.questions.length && !r.feedback && !r.reflection).at(-1);
  if (bare) return { round: bare, how: 'logged' };
  const next = nextRound(a, today);
  return next ? { round: next, how: 'next' } : { round: blankRound(), how: 'new' };
}
