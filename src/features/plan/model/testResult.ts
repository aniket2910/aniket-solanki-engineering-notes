// Changes to a test while you take and review it, and what its result means for the plan.

import { addDays } from '../../dsa/progress/dates.ts';
import type { DsaTest, Stuck, TestKind, TestProblem } from './testTypes.ts';
import type { PlanState } from './types.ts';

type Change = (s: PlanState) => PlanState;
/** Tests kept, about four months of them. */
const KEEP = 60;

const edit = (id: string, change: (t: DsaTest) => DsaTest): Change => (s) => (s.tests[id] ? { ...s, tests: { ...s.tests, [id]: change(s.tests[id]) } } : s);

/** Starting twice keeps the first one. A skipped test can still be taken. */
export const startTest = (t: DsaTest): Change => (s) =>
  s.tests[t.id] && !s.tests[t.id].skipped ? s : { ...s, tests: Object.fromEntries(Object.entries({ ...s.tests, [t.id]: t }).sort(([, a], [, b]) => b.startedAt - a.startedAt).slice(0, KEEP)) };

export const skipTest = (id: string, kind: TestKind, now: number): Change => startTest({ id, kind, minutes: 0, startedAt: now, skipped: true, problems: [], questions: [] });

export const editProblem = (test: string, problem: string, patch: Partial<TestProblem>) =>
  edit(test, (t) => ({ ...t, problems: t.problems.map((p) => (p.id === problem ? { ...p, ...patch } : p)) }));

/** The first pass counts. Running the code again later does not change the time. */
export const solve = (test: string, problem: string, where: TestProblem['where'], now: number) =>
  edit(test, (t) => ({ ...t, problems: t.problems.map((p) => (p.id === problem && !p.result && !t.finishedAt ? { ...p, result: 'solved', where, seconds: Math.round((now - t.startedAt) / 1000) } : p)) }));

/** Solving it after the test, the same day, still counts as solved late. */
export const solveLate = (test: string, problem: string, where: TestProblem['where'], on: string) =>
  edit(test, (t) => ({ ...t, problems: t.problems.map((p) => (p.id === problem && !p.result && t.finishedOn === on ? { ...p, result: 'late', where } : p)) }));

export const answerQuestion = (test: string, question: string, rated: NonNullable<TestProblem['rated']>) =>
  edit(test, (t) => ({ ...t, questions: t.questions.map((q) => (q.id === question ? { ...q, rated } : q)) }));

export const finishTest = (id: string, now: number, on: string) => edit(id, (t) => (t.finishedAt ? t : { ...t, finishedAt: now, finishedOn: on }));

export const reviewed = (t: DsaTest) => !!t.finishedAt && t.problems.every((p) => p.rated);
export const solvedIn = (t: DsaTest) => t.problems.filter((p) => p.result === 'solved').length;
/** Cleared: everything from topics you had revised. The problem from the next topic is a bonus. */
export const cleared = (t: DsaTest) => t.problems.filter((p) => p.role === 'covered').every((p) => p.result === 'solved');

/** Minutes the problems and questions really took: to the last solve when all are solved, else to the finish. */
export function minutesUsed(t: DsaTest): number {
  const all = t.problems.every((p) => p.result === 'solved') && !t.questions.length;
  const seconds = all ? Math.max(0, ...t.problems.map((p) => p.seconds ?? 0)) : ((t.finishedAt ?? t.startedAt) - t.startedAt) / 1000;
  return Math.max(1, Math.round(seconds / 60));
}

/** "52 of 60 min", or "84 min, 24 over". */
export function timeText(t: DsaTest): string {
  const used = minutesUsed(t);
  return used > t.minutes ? `${used} min, ${used - t.minutes} over` : `${used} of ${t.minutes} min`;
}

/** Topics missed in the last week's tests. The plan puts them first until the week is over. */
export function missedGroups(tests: Record<string, DsaTest>, today: string): string[] {
  const since = addDays(today, -7);
  const missed = Object.values(tests).filter((t) => t.finishedOn && t.finishedOn > since).flatMap((t) => t.problems.filter((p) => p.result !== 'solved').map((p) => p.group));
  return [...new Set(missed)].sort();
}

/** What stops you most often, over every reviewed test. */
export function stuckCounts(tests: Record<string, DsaTest>): [Stuck, number][] {
  const n = new Map<Stuck, number>();
  for (const p of Object.values(tests).flatMap((t) => t.problems)) if (p.stuck) n.set(p.stuck, (n.get(p.stuck) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]);
}
