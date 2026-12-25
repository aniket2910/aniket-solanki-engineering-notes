// One scout run at a time, held in this process: it carries on when you change page or close the
// tab, and the app picks the results up when it is back. The steps: your company boards and the job
// sites (no AI), web searches through Claude, then a second look at the jobs you already have, and pay and ratings. Without Claude the web searches,
// pay and ratings are left out.

import { randomUUID } from 'node:crypto';
import { fillIn } from '../../src/features/scout/model/merge.ts';
import { isoToday } from '../../src/features/tracker/model/empty.ts';
import type { Lane, Lead, ScoutRun } from '../../src/features/scout/model/types.ts';
import type { AiSettings } from '../ai/config.ts';
import { AiError, type Provider } from '../ai/provider.ts';
import { runTask } from '../ai/run.ts';
import type { Input } from '../ai/tasks/task.ts';
import { checkLink, type Checked } from './checkLink.ts';
import { addFacts } from './facts.ts';
import { boardsIn, readBoards } from './feeds/boards.ts';
import { readSites } from './feeds/readSites.ts';
import { recheck, trackedIn } from './recheck.ts';
import { lanesFor } from './lanes.ts';

const AT_ONCE = 3;
const LANE_MS = 12 * 60_000;

let current: { run: ScoutRun; abort: AbortController } | null = null;

export const currentRun = () => current?.run ?? null;

export function stopRun() {
  if (current && !current.run.finishedAt) current.abort.abort();
  return currentRun();
}

type Check = (url: string, role: string) => Promise<Checked>;

/** Adds new jobs; one that is already there only fills in what was missing. */
function add(run: ScoutRun, lane: Lane, leads: Lead[]) {
  for (const l of leads) {
    const same = run.leads.find((x) => x.id === l.id || x.url === l.url);
    if (same) Object.assign(same, fillIn(same, l));
    else {
      run.leads.push({ ...l, foundOn: run.day, seenOn: run.day });
      lane.found++;
    }
  }
  if (leads.length) run.rev++;
}

export function startRun(input: Input, settings: AiSettings, provider: Provider | null, check: Check = checkLink, boards = readBoards, sites = readSites): ScoutRun {
  if (current && !current.run.finishedAt) return current.run;
  const web = provider?.web ? provider : null;
  if (!web && !boardsIn(input).length && input.sites !== true) throw new AiError('Add a company board, or choose Claude in Settings so Job Scout can search the web.');
  const abort = new AbortController();
  const { signal } = abort;
  const today = isoToday(); // your local day, not UTC's
  const run: ScoutRun = { id: randomUUID(), startedAt: new Date().toISOString(), day: today, by: web?.by ?? 'company boards', rev: 0, leads: [], open: [], closed: [], lanes: [] };
  let urls = new Map<string, Set<string>>();
  current = { run, abort };

  // Stop ends the wait at once, even with a provider that cannot cancel its request.
  const stopped = new Promise<never>((_ok, fail) => signal.addEventListener('abort', () => fail(new AiError('Stopped')), { once: true }));
  stopped.catch(() => undefined);
  const ask = async (task: string, more: Input) => {
    const patient: Provider = { ...web!, ask: (q) => Promise.race([stopped, web!.ask({ ...q, signal, timeoutMs: LANE_MS })]) };
    return (await runTask(task, { ...input, ...more, today }, settings, patient)).result as Lead[];
  };

  /** A lane and its work, with one place for its state and errors. */
  const plan = (name: string, work: (lane: Lane) => Promise<void>) => {
    const lane: Lane = { name, state: 'waiting', found: 0, closed: 0, note: '', error: '' };
    run.lanes.push(lane);
    return async () => {
      if (signal.aborted) return void (lane.state = 'stopped');
      lane.state = 'searching';
      try {
        await work(lane);
        lane.state = signal.aborted ? 'stopped' : 'done';
      } catch (err) {
        lane.state = signal.aborted ? 'stopped' : 'failed';
        lane.error = signal.aborted ? '' : err instanceof Error ? err.message : 'The search failed.';
      }
    };
  };

  const missing = (failed: string[]) => (failed.length ? `, no answer from ${failed.slice(0, 3).join(', ')}${failed.length > 3 ? ` and ${failed.length - 3} more` : ''}` : '');
  const fromSites = async (lane: Lane) => {
    const { failed } = await sites(input, today, signal, (leads, done, all) => (add(run, lane, leads), void (lane.note = `${lane.found} found, ${done} of ${all} searches done`)));
    lane.note = `${lane.found} more found${missing(failed)}`;
  };
  const fromBoards = async (lane: Lane) => {
    const result = await boards(input, today, signal, (leads, done, all) => (add(run, lane, leads), void (lane.note = `${lane.found} found, ${done} of ${all} read`)));
    const { failed } = result;
    urls = result.urls;
    lane.note = `${lane.found} found${missing(failed)}`;
  };
  const fromWeb = (request: string) => async (lane: Lane) => {
    const leads = await ask('scout', { lane: request });
    const links = await Promise.all(leads.map((l) => check(l.url, l.role)));
    lane.closed = links.filter((x) => x === 'gone').length;
    if (!signal.aborted) add(run, lane, leads.flatMap((l, i) => { const link = links[i]; return link === 'gone' ? [] : [{ ...l, link }]; }));
  };

  const searches = [...(boardsIn(input).length ? [plan('Company boards', fromBoards)] : []), ...(input.sites === true ? [plan('Job sites', fromSites)] : []), ...(web ? lanesFor(input).map((l) => plan(l.name, fromWeb(l.ask))) : [])];
  const tracked = trackedIn(input);
  const again = tracked.length ? plan('Jobs you have', (lane) => recheck(run, lane, tracked, urls, check, signal)) : undefined;
  const last = web ? plan('Pay and ratings', (lane) => addFacts(run.leads, input, lane, (more) => ask('scout-facts', more), () => run.rev++)) : undefined;

  let next = 0;
  const worker = async () => {
    while (next < searches.length) await searches[next++]();
  };
  void Promise.all(Array.from({ length: AT_ONCE }, worker)).then(() => again?.()).then(() => last?.()).then(() => (run.finishedAt = new Date().toISOString()));
  return run;
}
