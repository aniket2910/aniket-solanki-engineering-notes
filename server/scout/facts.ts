// After the searches: pay, rating and stability for the jobs that lack them, a few companies per call.

import { fillIn } from '../../src/features/scout/model/merge.ts';
import type { Lane, Lead } from '../../src/features/scout/model/types.ts';
import type { Input } from '../ai/tasks/task.ts';

const COMPANIES_PER_CALL = 6;
const AT_ONCE = 3;
/** Keeps one run's use of your plan bounded. The rest are looked up on the next run. */
const MAX_COMPANIES = 24;

export type LookUp = (input: Input) => Promise<Lead[]>;

export async function addFacts(leads: Lead[], input: Input, lane: Lane, lookUp: LookUp, changed: () => void) {
  const known = new Set(Array.isArray(input.done) ? (input.done as unknown[]) : []);
  const byCompany = new Map<string, Lead[]>();
  const want = leads.filter((l) => !known.has(l.id) && (l.rating === undefined || (l.salaryMin ?? l.salaryMax) === undefined));
  for (const l of want) byCompany.set(l.company, [...(byCompany.get(l.company) ?? []), l]);
  // Most of your skills first, so the likeliest jobs are looked up if there are too many.
  const skills = new Set(Array.isArray(input.skills) ? (input.skills as string[]) : []);
  const score = (jobs: Lead[]) => Math.max(...jobs.map((l) => l.stack.filter((s) => skills.has(s)).length));
  const groups = [...byCompany.values()].sort((a, b) => score(b) - score(a)).slice(0, MAX_COMPANIES);
  const calls = Array.from({ length: Math.ceil(groups.length / COMPANIES_PER_CALL) }, (_, i) => groups.slice(i * COMPANIES_PER_CALL, (i + 1) * COMPANIES_PER_CALL).flat());

  let [next, done, problem] = [0, 0, ''];
  const worker = async () => {
    while (next < calls.length) {
      const jobs = calls[next++];
      try {
        const got = new Map((await lookUp({ ...input, jobs: jobs.map((l) => `${l.company} | ${l.role} | ${l.location}`).join('\n') })).map((l) => [l.id, l]));
        for (const l of jobs) {
          const f = got.get(l.id);
          if (f) Object.assign(l, fillIn(l, f), { why: l.why, concern: l.concern });
        }
        done += jobs.length;
        lane.note = `${done} of ${want.length} jobs`;
        changed();
      } catch (err) {
        problem = err instanceof Error ? err.message : 'The lookup failed.';
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  if (problem && !done) throw new Error(problem);
  if (!want.length) lane.note = 'nothing to add';
}
