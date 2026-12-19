// A made-up job search to look around with: two years, two targets, a dozen applications at every
// stage, rounds with questions, and a career journal. Every company is fictional. Dates are relative to today.

import { demoApplications } from './demoApps.ts';
import { withDemoJournal } from './demoJournal.ts';
import { saveApplication, saveRound, saveTarget } from './edits.ts';
import { addDaysIso, blankApplication, blankRound, blankTarget, emptyTracker, isoToday, newId } from './empty.ts';
import type { Application, Facts, Question, Round, RoundKind, Target, Topic, TrackerData, Went } from './types.ts';

export type DemoKit = ReturnType<typeof kit>;

function kit(today: string) {
  const at = (days: number) => addDaysIso(today, days);
  const q = (text: string, topic: Topic, went?: Went): Question => ({ id: newId(), text, topic, went });
  const round = (kind: RoundKind, days: number, outcome: Round['outcome'], questions: Question[] = [], extra: Partial<Round> = {}): Round => ({
    ...blankRound(),
    kind,
    on: at(days),
    outcome,
    questions,
    went: outcome === 'passed' ? 'strong' : outcome === 'failed' ? 'weak' : undefined,
    ...extra,
  });
  const facts = (f: Partial<Facts>): Facts => ({ location: '', stack: [], mustHaves: {}, dealBreakers: {}, ...f });
  const app = (target: Target, company: string, role: string, patch: Partial<Application>, rounds: Round[] = []) => ({
    app: { ...blankApplication(target.id), createdAt: `${patch.appliedOn ?? at(0)}T09:00:00.000Z`, company, role, ...patch },
    rounds,
  });
  return { at, q, round, facts, app };
}

function targets(year: number) {
  const now: Target = {
    ...blankTarget(year),
    title: 'SDE-2 Frontend',
    salaryMin: 3_200_000,
    salaryIdeal: 4_500_000,
    locations: ['Bengaluru', 'Pune'],
    workModes: ['remote', 'hybrid'],
    sizes: ['scaleup', 'enterprise'],
    stack: ['React', 'TypeScript', 'Node.js'],
    cultureWants: ['Code review', 'Ownership', 'Sane on-call'],
    dealBreakers: ['Bond period'],
    mustHaves: ['Product company'],
    notes: 'Move from feature work to owning a frontend platform.',
  };
  const before: Target = { ...blankTarget(year - 1), title: 'SDE-1 Full-stack', salaryMin: 1_800_000, locations: ['Bengaluru'], workModes: ['hybrid', 'onsite'], stack: ['React', 'Node.js'] };
  return { now, before };
}

/** The whole demo document. `today` is injectable so tests stay stable. */
export function buildDemo(today = isoToday()): TrackerData {
  const year = Number(today.slice(0, 4));
  const t = targets(year);
  let d = saveTarget(t.before)(saveTarget(t.now)({ ...emptyTracker(), onboarded: true }));
  for (const { app, rounds } of demoApplications(kit(today), t.now, t.before)) {
    d = saveApplication(app)(d);
    for (const r of rounds) d = saveRound(app.id, r)(d);
  }
  return withDemoJournal(d, today);
}
