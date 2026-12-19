// What a year of applications says: how far they got, how they ended, which sources work,
// and which topics come up (and trip you up) in interviews.

import { TOPIC } from './rounds.ts';
import { SOURCES, STATUS } from './status.ts';
import type { Application, Source, Status, Topic } from './types.ts';

export const FUNNEL = ['Applied', 'Screening', 'Interviewed', 'Offer'] as const;

const RANK: Record<Status, number> = {
  wishlist: 0,
  applied: 1,
  'rejected-no-interview': 1,
  ghosted: 1,
  withdrawn: 1,
  screening: 2,
  interviewing: 3,
  'rejected-after-interview': 3,
  offer: 4,
};

/** How far an application got: 0 not applied, 1 applied, 2 screened, 3 interviewed, 4 offer. Logged rounds count too. */
export function reached(a: Application): number {
  const fromRounds = a.rounds.some((r) => r.kind !== 'screen') ? 3 : a.rounds.length ? 2 : 0;
  const base = RANK[a.status];
  return base === 0 ? 0 : Math.max(base, fromRounds);
}

const ENDINGS: Status[] = ['rejected-no-interview', 'rejected-after-interview', 'withdrawn', 'ghosted'];

const count = <T extends string>(items: T[]) => {
  const m = new Map<T, number>();
  items.forEach((i) => m.set(i, (m.get(i) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

export function insights(apps: Application[]) {
  const steps = apps.map(reached);
  const funnel = FUNNEL.map((label, i) => ({ label, n: steps.filter((s) => s >= i + 1).length }));

  const endings = ENDINGS.map((s) => ({ status: s, label: STATUS[s].label, n: apps.filter((a) => a.status === s).length }));
  const endedAt = count(apps.filter((a) => a.status === 'rejected-after-interview').map((a) => a.endedAtRound.trim() || 'Round not noted'));

  const applied = apps.filter((a) => reached(a) >= 1);
  const sources = (Object.keys(SOURCES) as Source[])
    .map((s) => {
      const mine = applied.filter((a) => a.source === s);
      return { source: s, label: SOURCES[s], applied: mine.length, interviewed: mine.filter((a) => reached(a) >= 3).length };
    })
    .filter((s) => s.applied > 0)
    .sort((a, b) => b.applied - a.applied);

  const questions = apps.flatMap((a) => a.rounds.flatMap((r) => r.questions));
  const topics = (Object.keys(TOPIC) as Topic[])
    .map((t) => {
      const mine = questions.filter((q) => q.topic === t);
      return { topic: t, label: TOPIC[t], asked: mine.length, weak: mine.filter((q) => q.went === 'weak').length };
    })
    .filter((t) => t.asked > 0)
    .sort((a, b) => b.asked - a.asked);

  const rounds = apps.flatMap((a) => a.rounds);
  const decided = rounds.filter((r) => r.outcome !== 'pending');
  return {
    total: apps.length,
    funnel,
    endings,
    endedAt,
    sources,
    topics,
    rounds: { total: rounds.length, decided: decided.length, passed: decided.filter((r) => r.outcome === 'passed').length },
  };
}

export type Insights = ReturnType<typeof insights>;
