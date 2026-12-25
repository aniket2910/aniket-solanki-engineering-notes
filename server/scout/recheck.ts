// Are the jobs you already have still open? A job from a company board is closed when that board no
// longer lists it and its page is not there either. Any other link is opened again.

import type { Lane, ScoutRun } from '../../src/features/scout/model/types.ts';
import type { Input } from '../ai/tasks/task.ts';
import type { Checked } from './checkLink.ts';

const AT_ONCE = 6;
/** Links opened one by one; jobs still listed on a board need none. */
const MAX_LINKS = 60;

export interface Tracked {
  id: string;
  role: string;
  url: string;
  board?: string;
}

export const trackedIn = (input: Input): Tracked[] =>
  (Array.isArray(input.tracked) ? (input.tracked as Tracked[]) : []).filter((t) => t && [t.id, t.role, t.url].every((x) => typeof x === 'string')).slice(0, 600);

/** `urls` holds every link on each board read in this run. */
export async function recheck(run: ScoutRun, lane: Lane, tracked: Tracked[], urls: Map<string, Set<string>>, check: (url: string, role: string) => Promise<Checked>, signal: AbortSignal) {
  const found = new Set(run.leads.flatMap((l) => [l.id, l.url]));
  /** Each link to open, and whether not knowing counts as closed. */
  const links: { t: Tracked; delisted: boolean }[] = [];
  for (const t of tracked) {
    const listed = urls.get(t.board ?? '');
    if (found.has(t.id) || found.has(t.url) || listed?.has(t.url)) run.open.push(t.id);
    // An empty board is more likely a hiccup than every job closing at once, so look at the link.
    else links.push({ t, delisted: !!listed?.size });
  }
  const queue = links.sort((a, b) => Number(b.delisted) - Number(a.delisted)).slice(0, MAX_LINKS);
  let next = 0;
  const worker = async () => {
    while (next < queue.length && !signal.aborted) {
      const { t, delisted } = queue[next++];
      const state = await check(t.url, t.role);
      if (state === 'gone' || (delisted && state === 'unknown')) run.closed.push(t.id);
      if (state === 'live') run.open.push(t.id);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  run.rev++;
  lane.note = `${run.closed.length} closed, ${tracked.length - run.closed.length} kept`;
}
