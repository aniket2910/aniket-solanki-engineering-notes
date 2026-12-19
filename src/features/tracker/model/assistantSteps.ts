// Turns the assistant's actions into previewed steps: a sentence you can read, and the edit that
// runs when you confirm. A step that cannot run (no such application, two that match) says why.

import { findApp } from './assistantContext.ts';
import type { Action, Plan } from './assistantTypes.ts';
import { addNote, saveApplication, saveRound, saveTarget, setStatus } from './edits.ts';
import { blankApplication, blankRound, blankTarget, currentYear } from './empty.ts';
import { DECISION, offerFrom, offerLine, setOffer } from './offer.ts';
import { nextRound } from './roundPlan.ts';
import { ROUND_KIND } from './rounds.ts';
import { STATUS } from './status.ts';
import type { Application, Target, TrackerData } from './types.ts';

type Edit = (d: TrackerData) => TrackerData;

export interface Step {
  key: string;
  label: string;
  edit?: Edit;
  problem?: string;
  /** Two or more applications matched: pick one to make the step runnable. */
  candidates?: Application[];
  action: Action;
}

const facts = (a: Application, x: Action): Application['facts'] => ({
  ...a.facts,
  location: x.location || a.facts.location,
  workMode: x.workMode ?? a.facts.workMode,
  salaryMin: x.salaryMin ?? a.facts.salaryMin,
  salaryMax: x.salaryMax ?? a.facts.salaryMax,
});

function created(d: TrackerData, x: Action): Application {
  const mine = d.targets.filter((t) => t.year === currentYear());
  const base = blankApplication(mine.length === 1 ? mine[0].id : undefined);
  const status = x.status ?? 'applied';
  const appliedOn = status === 'wishlist' ? undefined : (x.appliedOn ?? base.appliedOn);
  return { ...base, company: x.company, role: x.role, status, appliedOn, source: x.source ?? 'other', jdUrl: x.jdUrl, notes: x.note, nextAction: x.nextAction, nextActionOn: x.nextActionOn, facts: facts(base, x) };
}

function updated(a: Application, x: Action): Application {
  return { ...a, role: x.role || a.role, jdUrl: x.jdUrl || a.jdUrl, source: x.source ?? a.source, appliedOn: x.appliedOn ?? a.appliedOn, nextAction: x.nextAction || a.nextAction, nextActionOn: x.nextActionOn ?? a.nextActionOn, facts: facts(a, x) };
}

function target(d: TrackerData, x: Action): Target {
  const title = x.targetTitle.toLowerCase();
  const old = d.targets.find((t) => t.year === currentYear() && t.title.toLowerCase() === title) ?? { ...blankTarget(), title: x.targetTitle };
  const more = <T extends string>(a: T[], b: T[]) => [...new Set([...a, ...b])];
  return { ...old, salaryMin: x.salaryMin ?? old.salaryMin, salaryIdeal: x.salaryMax ?? old.salaryIdeal, locations: more(old.locations, x.locations), workModes: more(old.workModes, x.workModes), stack: more(old.stack, x.stack), mustHaves: more(old.mustHaves, x.mustHaves), dealBreakers: more(old.dealBreakers, x.dealBreakers) };
}

/** The step for an action on an existing application, once it is known which one. */
export function onApp(a: Application, x: Action, key: string, currency = 'INR'): Step {
  const who = `${a.company}${a.role ? ` (${a.role})` : ''}`;
  switch (x.type) {
    case 'move_application':
      if (!x.status) return { key, action: x, label: `Move ${who}`, problem: 'It did not say to which stage.' };
      return { key, action: x, label: `Move ${who}: ${STATUS[a.status].label} → ${STATUS[x.status].label}`, edit: setStatus(a.id, x.status, x.endedAtRound) };
    case 'add_note':
      return { key, action: x, label: `Note on ${who}: “${x.note}”`, edit: x.note ? addNote(a.id, x.note) : undefined, problem: x.note ? undefined : 'The note is empty.' };
    case 'log_round': {
      const next = x.roundKind ? undefined : nextRound(a);
      const r = { ...blankRound(), kind: x.roundKind ?? next?.kind ?? 'other', on: x.roundOn ?? blankRound().on, time: x.roundTime, title: x.roundTitle || next?.title || '', outcome: x.roundOutcome ?? 'pending' };
      return { key, action: x, label: `Log a ${ROUND_KIND[r.kind]} round with ${who} on ${r.on}${r.time ? ` at ${r.time}` : ''}`, edit: saveRound(a.id, r) };
    }
    case 'set_offer': {
      const o = offerFrom(a.offer, { base: x.offerBase, bonus: x.offerBonus, stock: x.offerStock, joining: x.offerJoining, deadline: x.offerDeadline, decision: x.offerDecision }, currency);
      const what = [offerLine(o), o.decision !== 'pending' && DECISION[o.decision].toLowerCase()].filter(Boolean).join(', ');
      return { key, action: x, label: `Offer from ${who}${what ? `: ${what}` : ''}`, edit: setOffer(a.id, o) };
    }
    default:
      return { key, action: x, label: `Update ${who}`, edit: saveApplication(updated(a, x)) };
  }
}

/** Each step sees the ones before it, so "add Ridgeway, then note on Ridgeway" finds the new one. */
export function stepsFor(plan: Plan, d: TrackerData, refs: string[]): Step[] {
  let sim = d;
  return plan.actions.map((x, i) => {
    const step = stepFor(x, `${i}-${x.type}`, sim, refs);
    if (step.edit) sim = step.edit(sim);
    return step;
  });
}

function stepFor(x: Action, key: string, d: TrackerData, refs: string[]): Step {
  if (x.type === 'create_application') {
    if (!x.company) return { key, action: x, label: 'Add an application', problem: 'No company name was given.' };
    const app = created(d, x);
    return { key, action: x, label: `Add ${app.company}${app.role ? ` · ${app.role}` : ''} as ${STATUS[app.status].label}`, edit: saveApplication(app) };
  }
  if (x.type === 'set_target') {
    if (!x.targetTitle) return { key, action: x, label: 'Set a target', problem: 'No role title was given.' };
    return { key, action: x, label: `Set this year's target: ${x.targetTitle}`, edit: saveTarget(target(d, x)) };
  }
  const found = findApp(d, refs, x.match || x.company);
  if ('app' in found) return onApp(found.app, x, key, d.targets.find((t) => t.id === found.app.targetId)?.currency);
  if ('candidates' in found) return { key, action: x, label: `Which ${x.match || x.company}?`, candidates: found.candidates, problem: 'More than one application matches.' };
  return { key, action: x, label: x.match || x.company || 'An application', problem: 'No application matches that.' };
}
