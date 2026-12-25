// Every change to the scout document, as a pure function, like the tracker's edits.

import { blankApplication } from '../../tracker/model/empty.ts';
import type { Application } from '../../tracker/model/types.ts';
import { boardId, boardsOf, type Board } from './boards.ts';
import type { Change } from './learn.ts';
import type { Avoid, Focus, HideReason, Lead, LeadStatus, ScoutDoc } from './types.ts';

type Edit = (d: ScoutDoc) => ScoutDoc;

export const setLeadStatus = (id: string, status: LeadStatus, appId?: string): Edit => (d) => ({
  ...d,
  leads: d.leads.map((l) => (l.id === id ? { ...l, status, hiddenFor: undefined, appId: appId ?? l.appId } : l)),
});

/** Hides a job. "Not this company" also keeps the company's other jobs out of your main list. */
export const hideLead = (l: Lead, why?: HideReason): Edit => (d) => {
  const next = { ...d, leads: d.leads.map((x) => (x.id === l.id ? { ...x, status: 'hidden' as const, hiddenFor: why } : x)) };
  return why === 'company' ? avoid('companies', l.company)(next) : next;
};

const avoid = (key: keyof Avoid, value: string): Edit => (d) => (d.avoid[key].includes(value) ? d : { ...d, avoid: { ...d.avoid, [key]: [...d.avoid[key], value] } });
export const unavoid = (key: keyof Avoid, value: string): Edit => (d) => ({ ...d, avoid: { ...d.avoid, [key]: d.avoid[key].filter((x) => x !== value) } });

/** Accepts a suggestion. `focus` is the one in use, which may still be following your target. */
export const accept = (c: Change, focus: Focus): Edit => ('avoid' in c ? avoid(c.avoid, c.value) : setFocus({ ...focus, ...c.focus }));
export const ignore = (id: string): Edit => (d) => ({ ...d, ignored: [...new Set([...d.ignored, id])] });

export const setFocus = (focus: Focus | null): Edit => (d) => ({ ...d, focus });

export const setDaily = (daily: ScoutDoc['daily']): Edit => (d) => ({ ...d, daily });

export const addBoard = (b: Board): Edit => (d) => ({
  ...d,
  boards: boardsOf(d.boards, []).some((x) => boardId(x) === boardId(b)) ? d.boards : [...d.boards, b],
  removed: d.removed.filter((id) => id !== boardId(b)),
});

export const removeBoard = (b: Board): Edit => (d) => ({ ...d, boards: d.boards.filter((x) => boardId(x) !== boardId(b)), removed: [...new Set([...d.removed, boardId(b)])] });

/** A wishlist application with everything the scout learned, ready for the board. */
export function toApplication(l: Lead, targetId?: string): Application {
  const pay = l.payStated ? 'Pay is stated in the posting.' : l.salaryMax || l.salaryMin ? `Pay is an estimate${l.paySource ? ` (${l.paySource})` : ''}.` : '';
  const rated = l.rating ? `Rated ${l.rating}${l.ratingSource ? ` on ${l.ratingSource}` : ''}.` : '';
  return {
    ...blankApplication(targetId),
    company: l.company,
    role: l.role,
    source: 'job-board',
    jdUrl: l.url,
    status: 'wishlist',
    appliedOn: undefined,
    facts: { salaryMin: l.salaryMin, salaryMax: l.salaryMax, location: l.location, workMode: l.workMode, stack: l.stack, mustHaves: l.mustHaves, dealBreakers: l.dealBreakers },
    notes: ['Found by Job Scout.', l.why, l.concern && `Watch out: ${l.concern}`, pay, rated, l.stabilityNote].filter(Boolean).join('\n'),
  };
}
