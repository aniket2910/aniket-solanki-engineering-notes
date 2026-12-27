// Chooses the problems of a test. "Covered" ones come from topics you have revised, weakest first and
// each from a different topic. The last one is from the topic that comes next, to make you think
// without a method at hand. The order is shuffled, so its place gives nothing away.

import { addDays } from '../../dsa/progress/dates.ts';
import { rank } from '../../dsa/progress/levels.ts';
import { groupLevel } from './levels.ts';
import { byNeed } from './order.ts';
import { basisOf } from './state.ts';
import type { DsaTest, TestProblem, TestSlot } from './testTypes.ts';
import type { PlanGroup, PlanItem, PlanState, Progress } from './types.ts';

interface PickInput {
  slot: TestSlot;
  groups: PlanGroup[];
  progress: Progress;
  levels: PlanState['levels'];
  tests: Record<string, DsaTest>;
  today: string;
  now: number;
}

/** Problems from tests this recent are used again only when nothing else is left. */
const REST_TESTS = 5;

const shuffled = <T extends { id: string }>(items: T[], seed: string) => [...items].sort((a, b) => basisOf(seed, a.id).localeCompare(basisOf(seed, b.id)));

/** Takes from the front, one per topic first, then repeats topics if it must. */
function spread(items: PlanItem[], n: number): PlanItem[] {
  const out: PlanItem[] = [];
  for (const i of items) if (out.length < n && !out.some((o) => o.group === i.group)) out.push(i);
  for (const i of items) if (out.length < n && !out.includes(i)) out.push(i);
  return out;
}

export function pickTest({ slot, groups, progress, levels, tests, today, now }: PickInput): DsaTest {
  // A problem needs its page: without one there is nothing to run or to review.
  const dsa = groups.filter((g) => g.track === 'dsa').map((g) => ({ ...g, items: g.items.filter((i) => i.answer) }));
  const recent = new Set(Object.values(tests).sort((a, b) => b.startedAt - a.startedAt).slice(0, REST_TESTS).flatMap((t) => t.problems.map((p) => p.id)));
  const seen = (i: PlanItem) => !!progress[i.id]?.reviews;
  const weekAgo = addDays(today, -7);
  // Lower is better: rested, not done today, revised this week (for the weekly test), weak, and worth 20 to 30 minutes.
  const cost = (i: PlanItem) =>
    (recent.has(i.id) ? 1000 : 0) + (progress[i.id]?.lastDay === today ? 500 : 0) + (slot.kind === 'weekly' && (progress[i.id]?.lastDay ?? '') < weekAgo ? 100 : 0) + rank(progress[i.id]?.last ?? 'good') * 10 + Math.abs(i.fullMinutes - 25) / 5;

  const revised = shuffled(dsa.flatMap((g) => g.items.filter(seen)), slot.id).sort((a, b) => cost(a) - cost(b));
  // Too little revised so far: use the topics you said you know best.
  const known = [...dsa].sort((a, b) => rank(groupLevel(b, progress, levels[b.id]).level ?? 'shaky') - rank(groupLevel(a, progress, levels[a.id]).level ?? 'shaky') || a.order - b.order);
  const backup = known.flatMap((g) => shuffled(g.items.filter((i) => !seen(i) && !recent.has(i.id)), slot.id).slice(0, 1));
  const covered = spread([...revised.filter((i) => !recent.has(i.id)), ...backup, ...revised], slot.covered);

  const share = (g: PlanGroup) => g.items.filter(seen).length / Math.max(1, g.items.length);
  const taken = new Set(covered.map((i) => i.group));
  const upcoming = byNeed(dsa, progress, levels).filter((g) => !taken.has(g.id)).sort((a, b) => share(a) - share(b));
  const fresh = (g: PlanGroup) => [...g.items].filter((i) => !recent.has(i.id)).sort((a, b) => Number(seen(a)) - Number(seen(b)) || Math.abs(a.fullMinutes - 30) - Math.abs(b.fullMinutes - 30));
  const next = upcoming.flatMap((g) => fresh(g).slice(0, 1))[0];

  const as = (role: TestProblem['role']) => (i: PlanItem): TestProblem => ({ id: i.id, group: i.group, role });
  const theory = shuffled(groups.filter((g) => g.track === 'theory').flatMap((g) => g.items), slot.id);
  const questions = spread([...theory.filter(seen), ...theory], slot.questions).map((q) => ({ id: q.id }));
  return { id: slot.id, kind: slot.kind, minutes: slot.minutes, startedAt: now, problems: shuffled([...covered.map(as('covered')), ...(next ? [as('next')(next)] : [])], slot.id), questions };
}
