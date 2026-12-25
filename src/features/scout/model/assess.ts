// How one lead lines up with what you want. It uses the tracker's own fit rules, so an opening gets
// the same verdict here and on the board, plus a check on the years of experience asked for.

import { blankApplication, blankTarget } from '../../tracker/model/empty.ts';
import { fitChecks, verdict, type FitCheck } from '../../tracker/model/fit.ts';
import type { Application, Fit, Role, Target } from '../../tracker/model/types.ts';
import { avoided, emptyAvoid } from './learn.ts';
import { companyKey } from './parse.ts';
import { align, compareSkills } from './skills.ts';
import type { Avoid, Focus, Lead } from './types.ts';

export interface Assessed {
  lead: Lead;
  fit?: Fit;
  checks: FitCheck[];
  /** Nothing you asked for is broken. What is not known yet does not count against it. */
  matches: boolean;
  /** Found by the latest day's run. */
  isNew: boolean;
  have: string[];
  missing: string[];
  /** Your latest application to the same company, if any. */
  applied?: Application;
}

/** Years worked, from your roles; gaps between jobs do not count. */
export function yearsWorked(roles: Role[], now = new Date()): number {
  const month = (s: string | undefined) => {
    const m = /^(\d{4})-(\d{2})/.exec(s ?? '');
    return m ? Number(m[1]) * 12 + Number(m[2]) - 1 : undefined;
  };
  const today = now.getFullYear() * 12 + now.getMonth();
  const months = roles.reduce((sum, r) => {
    const start = month(r.start);
    return start === undefined ? sum : sum + Math.max(0, (month(r.end) ?? today) - start);
  }, 0);
  return Math.round((months / 12) * 10) / 10;
}

/** Your target as a focus. A posting may ask for up to a year more than you have. */
export function focusFrom(t: Target | undefined, years: number): Focus {
  return {
    skills: t?.stack ?? [],
    locations: t?.locations ?? [],
    workModes: t?.workModes ?? [],
    salaryMin: t?.salaryMin,
    cultureWants: t?.cultureWants ?? [],
    maxYears: years ? Math.floor(years) + 1 : undefined,
  };
}

const focused = (t: Target | undefined, f: Focus): Target => ({
  ...(t ?? blankTarget()),
  stack: f.skills,
  locations: f.locations,
  workModes: f.workModes,
  salaryMin: f.salaryMin,
  cultureWants: f.cultureWants,
});

function experience(f: Focus, l: Lead): FitCheck | null {
  if (f.maxYears === undefined) return null;
  if (l.minYears === undefined) return { label: 'Experience', result: 'unknown', detail: 'Not stated', critical: true };
  return { label: 'Experience', result: l.minYears <= f.maxYears ? 'pass' : 'fail', detail: `Asks for ${l.minYears}+ years, your limit is ${f.maxYears}`, critical: true };
}

export function assessor(target: Target | undefined, focus: Focus, mySkills: string[], apps: Application[], lastDay = '', avoid: Avoid = emptyAvoid()) {
  const want = focused(target, focus);
  const blank = blankApplication();
  const past = new Map<string, Application>();
  for (const a of [...apps].sort((x, y) => (x.appliedOn ?? '').localeCompare(y.appliedOn ?? ''))) past.set(companyKey(a.company), a);

  return (lead: Lead): Assessed => {
    const facts = { salaryMin: lead.salaryMin, salaryMax: lead.salaryMax, location: lead.location, workMode: lead.workMode, stack: align(lead.stack, focus.skills), mustHaves: lead.mustHaves, dealBreakers: lead.dealBreakers };
    const years = experience(focus, lead);
    const no = avoided(avoid, lead);
    // The size is not looked up, so it is left out rather than shown as an unknown on every card.
    const checks = [...fitChecks({ ...want, sizes: [] }, { ...blank, facts }), ...(years ? [years] : []), ...(no ? [no] : [])];
    const applied = past.get(companyKey(lead.company));
    return { lead, isNew: lead.foundOn === lastDay, fit: verdict(checks), checks, matches: !checks.some((c) => c.result === 'fail'), ...compareSkills(lead.stack, mySkills), applied: applied?.id === lead.appId ? undefined : applied };
  };
}
