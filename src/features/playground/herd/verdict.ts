// Turns the numbers of a run into goals and a plain explanation.

import { MODEL, type Cause, type Fixes, type Run, type Settings } from './types.ts';

export const SLOW = 1_000;

export interface Goal {
  label: string;
  met: boolean;
}

export function goals(run: Run): Goal[] {
  return [
    { label: 'No page request fails', met: run.failed === 0 },
    { label: 'Nobody waits more than 1 second', met: run.failed === 0 && run.slowest <= SLOW },
    { label: 'Other features keep working', met: run.other.failed === 0 },
  ];
}

export const passed = (run: Run) => goals(run).every((g) => g.met);

/** The database still has a long line when the run ends: it will not recover by itself. */
export const stuck = (run: Run, s: Settings) => run.samples.slice(-10).every((x) => x.waiting > s.connections * 2);

const START: Record<Cause, string> = {
  hot: 'One popular item expired, and every request for it went to the database with the same question.',
  mass: `${MODEL.items} items were saved at the same moment, so they also expired at the same moment.`,
  restart: 'The cache came back empty, so every item had to be built again at once.',
};

/** What to learn from this run, most important first. */
export function explain(cause: Cause, fixes: Fixes, s: Settings, run: Run): string[] {
  const out: string[] = [];
  if (passed(run)) out.push('All goals are met. The database never gets more work than it can finish in time.');
  else out.push(START[cause]);
  if (stuck(run, s)) out.push('The database never catches up. Slow rebuilds let more duplicate queries start, and those make the rebuilds even slower. The trigger is gone but the overload stays. This is called a metastable failure.');
  if (cause === 'hot' && fixes.jitter) out.push('Random expiry does not help here. It spreads many items over time, but this is one item.');
  if (cause === 'restart' && fixes.jitter && !passed(run)) out.push('Random expiry adds work here. Items live for a shorter time, so more rebuilds arrive while the database is already busy.');
  if (cause !== 'restart' && fixes.replica) out.push('The spare cache is not used in this run, because the cache did not go down.');
  if (cause === 'restart' && !fixes.replica && fixes.early) out.push('Early refresh cannot stop the first wave, because an empty cache has nothing to refresh.');
  if (cause === 'restart' && !fixes.replica && fixes.stale) out.push('Old answers cannot stop the first wave, because the restart removed them too.');
  if (cause !== 'hot' && fixes.merge === 'server' && !passed(run)) out.push(`Each server sends its own rebuild, so one item can still cost up to ${s.servers} queries.`);
  if (fixes.cap && run.failed > 0) out.push('The limit turned some page requests away quickly. That is a choice: a few people see an error, but the other features stay safe.');
  if (run.stale > 0) out.push(`${run.stale.toLocaleString('en-US')} requests got an old answer. Fine for a product page, not for a bank balance.`);
  return out;
}
