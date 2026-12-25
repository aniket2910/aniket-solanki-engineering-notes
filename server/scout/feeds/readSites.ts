// Searches every job site for each of your main skills. One request at a time per site, to be polite.

import { daysOld } from '../../../src/features/scout/model/age.ts';
import type { Lead } from '../../../src/features/scout/model/types.ts';
import type { Input } from '../../ai/tasks/task.ts';
import { SITES, type Site } from './sites.ts';
import { strings, toLead } from './toLead.ts';

const MAX_SKILLS = 5;
/** Job sites keep postings nobody took down; older than this is almost never a real opening. */
const MAX_DAYS = 180;

export interface SitesResult {
  /** Sites that did not answer this time. */
  failed: string[];
}

/** Calls `found` after each search, so jobs show up while the rest go on. */
export async function readSites(input: Input, today: string, signal: AbortSignal, found: (leads: Lead[], done: number, all: number) => void, sites: Site[] = SITES): Promise<SitesResult> {
  const skills = strings(input.skills).slice(0, MAX_SKILLS);
  const asks = skills.length ? skills : [String(input.title || 'software engineer')];
  const failed: string[] = [];
  let done = 0;
  await Promise.all(
    sites.map(async (site) => {
      const seen = new Set<string>();
      for (const skill of asks) {
        if (signal.aborted) return;
        const leads: Lead[] = [];
        try {
          for (const p of await site.search(skill, input)) {
            if (signal.aborted) return;
            if (!p.company || seen.has(p.url) || (daysOld(p, today) ?? 0) > MAX_DAYS) continue;
            seen.add(p.url);
            const lead = await toLead(p, { company: p.company, type: p.company === 'Amazon' ? 'product' : undefined, source: site.name }, input, today).catch(() => undefined);
            if (lead) leads.push(lead);
          }
        } catch {
          if (!failed.includes(site.name)) failed.push(site.name);
        }
        if (!signal.aborted) found(leads, ++done, sites.length * asks.length);
      }
    }),
  );
  return { failed };
}
