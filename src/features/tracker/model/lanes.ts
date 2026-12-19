// I19: resume lanes, the kinds of journal entry, and the rules every bullet is checked against:
// "accomplished X, measured by Y, by doing Z", one line, a real number or scope, ATS-safe text.

import type { Lane, WinKind } from './journalTypes.ts';

export const LANES: Record<Lane, string> = { frontend: 'Frontend', backend: 'Backend', fullstack: 'Full stack', cloud: 'Cloud', leadership: 'Leadership' };

export const WIN_KIND: Record<WinKind, string> = { work: 'Work', promotion: 'Promotion', bonus: 'Bonus', award: 'Award', certification: 'Certification' };

/** Entries that go under Achievements on a resume rather than as an experience bullet. */
export const isAchievement = (kind: WinKind) => kind !== 'work';

const WEAK = /^(worked on|responsible for|helped|assisted|involved in|participated in|was part of|tasked with)\b/i;
const MAX_WORDS = 32;

/** What a bullet breaks, in plain words. Empty when it follows every rule. */
export function checkBullet(text: string): string[] {
  const t = text.trim();
  if (!t) return [];
  const words = t.split(/\s+/).length;
  return [
    /—|–|--/.test(t) && 'Has a dash: use a comma, colon or brackets',
    words > MAX_WORDS && `Too long for one line (${words} words, aim for under ${MAX_WORDS})`,
    !/\d/.test(t) && 'No number: add the measure, or the scope (users, teams, records)',
    WEAK.test(t) && 'Opens with a task, not an outcome: start with what changed',
    /\b(I|we|my|our)\b/.test(t) && 'Drop "I" and "we": start with the verb',
    /[^\x20-\x7E₹]/.test(t.replace(/[“”‘’]/g, '')) && 'Has symbols an applicant tracking system may garble',
  ].filter((x): x is string => !!x);
}

/** "Riya Shah" + "Acme Corp" → "Riya_Shah_Acme_Corp_Resume". */
export function fileName(name: string, company: string): string {
  const part = (s: string) => s.trim().replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return [part(name) || 'Resume', part(company)].filter(Boolean).join('_') + (part(name) ? '_Resume' : '');
}
