// Strong fit, borderline or below bar: worked out from a target's criteria and what you know
// about the opening. Every verdict comes with the checks behind it, so it is never a black box.

import type { Application, Fit, Target } from './types.ts';

export type CheckResult = 'pass' | 'fail' | 'unknown';
export interface FitCheck {
  label: string;
  result: CheckResult;
  detail: string;
  /** A critical failure (pay, a must-have, a deal-breaker) puts the opening below the bar. */
  critical: boolean;
}

const norm = (s: string) => s.trim().toLowerCase();
const has = (list: string[], v: string) => list.some((x) => norm(x) === norm(v));
const fmt = (n: number) => n.toLocaleString('en-IN');

function salary(t: Target, a: Application): FitCheck | null {
  if (!t.salaryMin) return null;
  const top = a.facts.salaryMax ?? a.facts.salaryMin;
  if (top === undefined) return { label: 'Pay', result: 'unknown', detail: 'Range not known yet', critical: true };
  const ok = top >= t.salaryMin;
  return { label: 'Pay', result: ok ? 'pass' : 'fail', detail: `Up to ${fmt(top)} vs your minimum ${fmt(t.salaryMin)} ${t.currency}`, critical: true };
}

function workMode(t: Target, a: Application): FitCheck | null {
  if (!t.workModes.length) return null;
  const m = a.facts.workMode;
  if (!m) return { label: 'Work mode', result: 'unknown', detail: 'Not known yet', critical: false };
  return { label: 'Work mode', result: t.workModes.includes(m) ? 'pass' : 'fail', detail: `${m} (you want ${t.workModes.join(' or ')})`, critical: false };
}

function location(t: Target, a: Application): FitCheck | null {
  if (!t.locations.length) return null;
  if (a.facts.workMode === 'remote') return { label: 'Location', result: 'pass', detail: 'Remote', critical: false };
  const where = norm(a.facts.location);
  if (!where) return { label: 'Location', result: 'unknown', detail: 'Not known yet', critical: false };
  const ok = t.locations.some((l) => where.includes(norm(l)) || norm(l).includes(where));
  return { label: 'Location', result: ok ? 'pass' : 'fail', detail: `${a.facts.location} (you want ${t.locations.join(', ')})`, critical: false };
}

function size(t: Target, a: Application): FitCheck | null {
  if (!t.sizes.length) return null;
  const s = a.facts.size;
  if (!s) return { label: 'Company size', result: 'unknown', detail: 'Not known yet', critical: false };
  return { label: 'Company size', result: t.sizes.includes(s) ? 'pass' : 'fail', detail: s, critical: false };
}

function stack(t: Target, a: Application): FitCheck | null {
  if (!t.stack.length) return null;
  if (!a.facts.stack.length) return { label: 'Tech stack', result: 'unknown', detail: 'Not known yet', critical: false };
  const shared = t.stack.filter((x) => has(a.facts.stack, x));
  const detail = shared.length ? `${shared.length} of ${t.stack.length}: ${shared.join(', ')}` : 'None of your stack';
  return { label: 'Tech stack', result: shared.length ? 'pass' : 'fail', detail, critical: false };
}

function mustHaves(t: Target, a: Application): FitCheck[] {
  return t.mustHaves.map((m) => {
    const v = a.facts.mustHaves[m];
    const result: CheckResult = v === undefined ? 'unknown' : v ? 'pass' : 'fail';
    return { label: m, result, detail: v === undefined ? 'Not known yet' : v ? 'Met' : 'Not met', critical: true };
  });
}

function dealBreakers(t: Target, a: Application): FitCheck | null {
  if (!t.dealBreakers.length) return null;
  const hit = t.dealBreakers.filter((d) => a.facts.dealBreakers[d] === true);
  const clear = t.dealBreakers.filter((d) => a.facts.dealBreakers[d] === false);
  if (hit.length) return { label: 'Deal-breakers', result: 'fail', detail: hit.join(', '), critical: true };
  const result: CheckResult = clear.length === t.dealBreakers.length ? 'pass' : 'unknown';
  return { label: 'Deal-breakers', result, detail: result === 'pass' ? 'None present' : `${t.dealBreakers.length - clear.length} not checked yet`, critical: true };
}

export function fitChecks(t: Target, a: Application): FitCheck[] {
  const checks = [salary(t, a), workMode(t, a), location(t, a), size(t, a), stack(t, a), dealBreakers(t, a), ...mustHaves(t, a)];
  return checks.filter((c): c is FitCheck => c !== null);
}

/** Nothing known yet: no verdict. A critical failure is below the bar; any other failure, or more than one unknown, is borderline. */
export function verdict(checks: FitCheck[]): Fit | undefined {
  if (checks.every((c) => c.result === 'unknown')) return undefined;
  if (checks.some((c) => c.result === 'fail' && c.critical)) return 'below';
  if (checks.some((c) => c.result === 'fail')) return 'borderline';
  return checks.filter((c) => c.result === 'unknown').length <= 1 ? 'strong' : 'borderline';
}

export function assessFit(t: Target | undefined, a: Application) {
  const checks = t ? fitChecks(t, a) : [];
  const computed = verdict(checks);
  return { fit: a.fitOverride ?? computed, computed, checks, overridden: a.fitOverride !== undefined };
}

export const FIT_LABEL: Record<Fit, string> = { strong: 'Strong fit', borderline: 'Borderline fit', below: 'Below the bar' };
