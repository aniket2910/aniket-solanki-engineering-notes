// Which postings on a board are worth reading: the right kind of job, in a place that can work.

import type { Input } from '../../ai/tasks/task.ts';
import type { Posting } from './posting.ts';

/** Where you are, from the currency you are paid in: enough to read "Remote, India" correctly. */
const HOME: Record<string, { name: string; code: string; pattern: RegExp }> = {
  INR: { name: 'India', code: 'in', pattern: /\bindia\b/i },
  USD: { name: 'the US', code: 'us', pattern: /\b([Uu]nited [Ss]tates|USA|U\.S\.|US)\b/ },
  GBP: { name: 'the UK', code: 'gb', pattern: /\b(united kingdom|uk|england)\b/i },
  CAD: { name: 'Canada', code: 'ca', pattern: /\bcanada\b/i },
  AUD: { name: 'Australia', code: 'au', pattern: /\baustralia\b/i },
  SGD: { name: 'Singapore', code: 'sg', pattern: /\bsingapore\b/i },
};
export const homeOf = (input: Input) => HOME[String(input.currency ?? 'INR')];

const JOB = /\b(software|full[\s-]?stack|front[\s-]?end|back[\s-]?end|web|product|platform|applications?|ui)\b.*\b(engineer|developer)\b|\b(engineer|developer)\b.*\b(software|full[\s-]?stack|front[\s-]?end|back[\s-]?end|web)\b|\bsde\b|\bsoftware development engineer\b|\bmember of technical staff\b/i;
const NOT_MINE = 'staff principal distinguished fresher freshers trainee lead manager director architect head vp intern internship graduate student sales support solutions customer test testing qa sdet quality automation data ml ai machine-learning devops sre reliability security network android ios mobile embedded firmware hardware forward deployed field salesforce sap'.split(' ');

/** The right kind of role. Words in your own target ("Data Engineer") are never held against a job. */
export function rightRole(title: string, wanted: string): boolean {
  const mine = new Set(wanted.toLowerCase().split(/[^a-z]+/));
  const words = title.replace(/member of technical staff/i, 'member').toLowerCase().split(/[^a-z]+/);
  return JOB.test(title) && !NOT_MINE.some((w) => !mine.has(w) && words.includes(w));
}

const same = (s: string) => s.toLowerCase().replace(/bangalore/g, 'bengaluru').replace(/gurgaon/g, 'gurugram');
const WORLD = /anywhere|worldwide|global|apac|asia/i;
export type Place = 'wanted' | 'home' | 'unsure' | undefined;

/** wanted: a place you listed. home: elsewhere in your country, or remote there. unsure: "Remote", with no country. */
export function placeOf(p: Posting, input: Input): Place {
  const where = same(p.location);
  const cities = (Array.isArray(input.locations) ? input.locations : []).filter((l): l is string => typeof l === 'string' && !/^remote/i.test(l));
  if (cities.some((c) => where.includes(same(c)))) return 'wanted';
  if (homeOf(input)?.pattern.test(p.location)) return 'home';
  if (p.workMode !== 'remote') return undefined;
  if (WORLD.test(where)) return 'home';
  // Only the word "Remote": any country named beside it is somewhere else.
  return where.replace(/remote|fully|only|work from home|[^a-z]/g, '') === '' ? 'unsure' : undefined;
}
