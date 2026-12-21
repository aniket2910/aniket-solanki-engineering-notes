// The interview loop as one list of steps: the company's expected rounds (from prep) in order, each
// paired with the round you logged for it, plus any logged round the prep did not foresee. The
// application page shows one step at a time instead of prep and rounds as two long lists.

import type { PrepRound } from './aiTypes.ts';
import { kindOf } from './roundPlan.ts';
import type { Round } from './roundTypes.ts';
import type { Application } from './types.ts';

export type StepState = 'passed' | 'failed' | 'scheduled' | 'done' | 'upcoming';

export interface RoundStep {
  /** Stable within one render: "p2" for the third prep step, or the logged round's id. */
  key: string;
  name: string;
  prep?: PrepRound;
  round?: Round;
  state: StepState;
}

/** "Technical Round 1: deep-dive (Mon 22 Dec)" → "technical round 1 deep dive". */
const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

function similar(a: string, b: string): boolean {
  const x = words(a);
  const y = words(b);
  if (!x || !y) return false;
  if (x === y || x.includes(y) || y.includes(x)) return true;
  const xs = new Set(x.split(' '));
  const ys = y.split(' ');
  const shared = ys.filter((w) => xs.has(w)).length;
  return shared / Math.max(xs.size, ys.length) >= 0.6;
}

function stateOf(round: Round | undefined, prep: PrepRound | undefined, today: string): StepState {
  if (round) return round.outcome !== 'pending' ? round.outcome : round.on >= today ? 'scheduled' : 'done';
  return prep && /\(done\)|\bdone\b/i.test(prep.name) ? 'done' : 'upcoming';
}

/** Pairs each logged round with the prep step it is (by name, then by kind), in the prep's order. */
export function roundSteps(app: Application, today: string): RoundStep[] {
  const prep = app.prep?.rounds ?? [];
  const logged = [...app.rounds].sort((a, b) => a.on.localeCompare(b.on));
  const taken = new Map<number, Round>();
  const extra: Round[] = [];
  for (const r of logged) {
    const label = r.title || r.kind;
    let at = prep.findIndex((p, i) => !taken.has(i) && similar(p.name, label));
    if (at < 0 && r.kind !== 'other') at = prep.findIndex((p, i) => !taken.has(i) && kindOf(p) === r.kind);
    if (at >= 0) taken.set(at, r);
    else extra.push(r);
  }
  const fromPrep = prep.map((p, i): RoundStep => {
    const round = taken.get(i);
    return { key: round?.id ?? `p${i}`, name: p.name, prep: p, round, state: stateOf(round, p, today) };
  });
  const fromLog = extra.map((r): RoundStep => ({ key: r.id, name: r.title || r.kind, round: r, state: stateOf(r, undefined, today) }));
  return [...fromPrep, ...fromLog];
}

/** The step to open first: the next scheduled round, else the first one still ahead, else the last. */
export function focusStep(steps: RoundStep[]): string | undefined {
  return (steps.find((s) => s.state === 'scheduled') ?? steps.find((s) => s.state === 'upcoming') ?? steps.at(-1))?.key;
}
