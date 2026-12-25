// Everything the Job Scout page shows, put together: your target and profile from the tracker, the
// focus you set, and each lead checked against them. Changing the focus re-sorts the leads at once.

import { useMemo } from 'react';
import type { Target, TrackerData } from '../../tracker/model/types';
import { assessor, focusFrom, yearsWorked } from '../model/assess';
import { boardsOf } from '../model/boards';
import { dayOf } from '../model/daily';
import { lessons } from '../model/learn';
import { profileSkills, unique } from '../model/skills';
import type { Focus, ScoutDoc } from '../model/types';

/** The year's target, or the latest one. */
export const targetFor = (d: TrackerData, year: number) => d.targets.find((t) => t.year === year) ?? d.targets.at(-1);

const MAX_KNOWN = 80;

export function useLeads(tracker: TrackerData, target: Target | undefined, doc: ScoutDoc) {
  const years = useMemo(() => yearsWorked(tracker.roles), [tracker.roles]);
  // The skills you aim to use are yours too, even if your profile does not list them yet.
  const mine = useMemo(() => unique([...(target?.stack ?? []), ...profileSkills(tracker.profile.skills)]), [target, tracker.profile.skills]);
  const usual = useMemo(() => focusFrom(target, years), [target, years]);
  const focus = doc.focus ?? usual;
  const lastDay = dayOf(doc.runs[0]);
  const rows = useMemo(() => doc.leads.map(assessor(target, focus, mine, tracker.applications, lastDay, doc.avoid)), [doc.leads, doc.avoid, lastDay, target, focus, mine, tracker.applications]);
  return { years, mine, usual, focus, rows };
}

/** What a run sends to Claude: what you want and your skills. Never your name, employer or contacts. */
export function scoutInput(tracker: TrackerData, target: Target | undefined, doc: ScoutDoc, focus: Focus, years: number, mine: string[]) {
  const known = [...tracker.applications.map((a) => `${a.company}: ${a.role}`).reverse(), ...doc.leads.map((l) => `${l.company}: ${l.role}`)];
  return {
    title: target?.title ?? '',
    years: years ? String(years) : '',
    maxYears: focus.maxYears === undefined ? '' : String(focus.maxYears),
    skills: focus.skills,
    otherSkills: mine.filter((s) => !focus.skills.includes(s)),
    locations: focus.locations,
    workModes: focus.workModes,
    salaryMin: focus.salaryMin ? String(focus.salaryMin) : '',
    currency: target?.currency ?? 'INR',
    cultureWants: focus.cultureWants,
    mustHaves: target?.mustHaves ?? [],
    dealBreakers: target?.dealBreakers ?? [],
    ...lessons(doc.leads, doc.avoid),
    /** Also search the job sites by skill. */
    sites: true,
    boards: boardsOf(doc.boards, doc.removed),
    /** Already looked up, so Claude is not asked again. */
    done: doc.leads.filter((l) => l.rating !== undefined && (l.salaryMin ?? l.salaryMax) !== undefined).map((l) => l.id),
    /** Looked at again, to see which have closed. */
    tracked: doc.leads.filter((l) => !l.closedOn && l.status !== 'hidden').map(({ id, role, url, board }) => ({ id, role, url, board })),
    known: [...new Set(known)].slice(0, MAX_KNOWN).join('; '),
  };
}
