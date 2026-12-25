// Learning from the jobs you hide. "Not this company" applies at once. Any other reason only becomes
// a suggestion, after two jobs, and changes nothing until you accept it.

import { isObj, strs } from '../../tracker/model/aiParse.ts';
import type { FitCheck } from '../../tracker/model/fit.ts';
import type { Assessed } from './assess.ts';
import { companyKey } from './parse.ts';
import { skillKey } from './skills.ts';
import type { Avoid, Focus, HideReason, Lead } from './types.ts';
import { cityOf } from './view.ts';

export const REASONS: Record<HideReason, string> = { company: 'Not this company', role: 'Not my kind of work', skills: 'Wrong tech stack', pay: 'Pay too low', senior: 'Too senior', place: 'Wrong place' };
const ENOUGH = 2;
const MAX_SHOWN = 4;

export const emptyAvoid = (): Avoid => ({ companies: [], skills: [], words: [], places: [] });
export const asAvoid = (v: unknown): Avoid => (isObj(v) ? { companies: strs(v.companies, 200), skills: strs(v.skills, 60), words: strs(v.words, 60), places: strs(v.places, 60) } : emptyAvoid());

const COMMON = new Set('software engineer engineering developer development senior junior associate sde swe mts member technical staff iii full stack fullstack application applications product platform remote hybrid onsite india and the for with team based'.split(' '));
const wordsOf = (title: string) => [...new Set(title.toLowerCase().replace(/\(.*?\)/g, ' ').split(/[^a-z+#]+/))].filter((w) => w.length > 2 && !COMMON.has(w));

/** What you said no to in this job, as one failed check, or null. */
export function avoided(avoid: Avoid, l: Lead): FitCheck | null {
  const said = (label: string, detail: string, critical = false): FitCheck => ({ label, result: 'fail', detail, critical });
  if (avoid.companies.some((c) => companyKey(c) === companyKey(l.company))) return said('Company', 'You said no to this company', true);
  const words = wordsOf(l.role);
  const word = avoid.words.find((w) => words.includes(w));
  if (word) return said('Kind of work', `You avoid jobs with "${word}" in the title`);
  const skill = avoid.skills.find((s) => l.stack.some((x) => skillKey(x) === skillKey(s)));
  if (skill) return said('Skill', `You avoid jobs that ask for ${skill}`);
  const place = avoid.places.find((p) => p === cityOf({ lead: l }));
  return place ? said('Place', `You avoid jobs in ${place}`) : null;
}

export type Change = { avoid: keyof Avoid; value: string } | { focus: Partial<Focus> };
export interface Suggestion {
  id: string;
  /** "You hid 3 jobs that ask for Java." */
  because: string;
  /** "Avoid Java" */
  action: string;
  change: Change;
  /** Jobs in your main list it would move out. */
  moves: number;
}

const upTo = (n: number, step: number) => (Math.floor(n / step) + 1) * step;

export function suggestions(rows: Assessed[], focus: Focus, avoid: Avoid, ignored: string[], money: (n: number) => string): Suggestion[] {
  const hidden = (why: HideReason) => rows.filter((r) => r.lead.status === 'hidden' && r.lead.hiddenFor === why);
  const main = rows.filter((r) => r.lead.status === 'new' && !r.lead.closedOn && r.matches);
  const saved = rows.filter((r) => r.lead.status === 'saved');
  const moves = (gone: (l: Lead) => boolean) => main.filter((r) => gone(r.lead)).length;

  /** A value shared by two or more of the hidden jobs, and by none that you put on your board. */
  const shared = (why: HideReason, key: keyof Avoid, values: (r: Assessed) => string[], because: (v: string) => string): Suggestion[] => {
    const count = new Map<string, number>();
    for (const r of hidden(why)) for (const v of new Set(values(r))) count.set(v, (count.get(v) ?? 0) + 1);
    const liked = new Set(saved.flatMap(values));
    return [...count].filter(([v, n]) => n >= ENOUGH && !liked.has(v) && !avoid[key].includes(v)).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([v, n]) => ({
      id: `${key}:${v}`,
      because: `You hid ${n} jobs ${because(v)}.`,
      action: `Avoid ${key === 'words' ? `"${v}"` : v}`,
      change: { avoid: key, value: v },
      moves: moves((l) => !!avoided({ ...emptyAvoid(), [key]: [v] }, l)),
    }));
  };

  const limits: Suggestion[] = [];
  const pays = hidden('pay').flatMap((r) => r.lead.salaryMax ?? r.lead.salaryMin ?? []);
  const floor = pays.length ? upTo(Math.max(...pays), Math.max(...pays) >= 1_000_000 ? 100_000 : 5_000) : 0;
  if (pays.length >= ENOUGH && floor > (focus.salaryMin ?? 0))
    limits.push({ id: `pay:${floor}`, because: `You hid ${pays.length} jobs for their pay, up to ${money(Math.max(...pays))}.`, action: `Set my pay floor to ${money(floor)}`, change: { focus: { salaryMin: floor } }, moves: moves((l) => (l.salaryMax ?? l.salaryMin ?? Infinity) < floor) });
  const asked = hidden('senior').flatMap((r) => r.lead.minYears ?? []);
  const limit = Math.min(...asked) - 1;
  if (asked.length >= ENOUGH && limit >= 1 && limit < (focus.maxYears ?? Infinity))
    limits.push({ id: `years:${limit}`, because: `You hid ${asked.length} jobs as too senior, from ${limit + 1} years up.`, action: `Skip jobs that ask for ${limit + 1} years or more`, change: { focus: { maxYears: limit } }, moves: moves((l) => (l.minYears ?? 0) > limit) });

  return [
    ...limits,
    ...shared('skills', 'skills', (r) => r.missing, (v) => `that ask for ${v}`),
    ...shared('role', 'words', (r) => wordsOf(r.lead.role), (v) => `with "${v}" in the title`),
    ...shared('place', 'places', (r) => [cityOf(r)], (v) => `in ${v}`),
  ].filter((s) => !ignored.includes(s.id)).slice(0, MAX_SHOWN);
}

/** What a web search is told about your choices: the reasons, never anything about you. */
export function lessons(leads: Lead[], avoid: Avoid) {
  const no = leads.filter((l) => l.status === 'hidden' && l.hiddenFor).sort((a, b) => b.seenOn.localeCompare(a.seenOn));
  const never = [avoid.companies.length && `companies: ${avoid.companies.join(', ')}`, avoid.skills.length && `jobs built on: ${avoid.skills.join(', ')}`, avoid.words.length && `roles about: ${avoid.words.join(', ')}`, avoid.places.length && `places: ${avoid.places.join(', ')}`];
  return { avoid: never.filter(Boolean).join('; '), saidNo: no.slice(0, 20).map((l) => `${l.role} at ${l.company} (${REASONS[l.hiddenFor!].toLowerCase()})`).join('; ') };
}
