// Cleans the assistant's answer into a Plan. Runs on the server (what the model returned) and is
// safe to run again in the browser. Anything malformed is dropped, never guessed.

import { ACTION_TYPES, OUT_OF_SCOPE, type Action, type Plan } from './assistantTypes.ts';
import { DECISION, type Decision } from './offer.ts';
import { ROUND_KIND } from './rounds.ts';
import { ALL_STATUSES } from './status.ts';
import type { RoundKind, Source, WorkMode } from './types.ts';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 400) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const strs = (v: unknown) => (Array.isArray(v) ? v.map((x) => str(x, 120)).filter(Boolean).slice(0, 20) : []);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : undefined);
const oneOf = <T extends string>(v: unknown, all: readonly T[]) => (all.includes(v as T) ? (v as T) : undefined);
const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.trim()) ? v.trim() : undefined);
const url = (v: unknown) => (typeof v === 'string' && /^https?:\/\/\S+$/.test(v.trim()) ? v.trim() : '');

const WORK: WorkMode[] = ['remote', 'hybrid', 'onsite'];
const SOURCES: Source[] = ['referral', 'linkedin', 'career-page', 'recruiter', 'job-board', 'other'];
const KINDS = Object.keys(ROUND_KIND) as RoundKind[];

function action(v: unknown): Action[] {
  const type = isObj(v) ? oneOf(v.type, ACTION_TYPES) : undefined;
  if (!type || !isObj(v)) return [];
  return [
    {
      type,
      match: str(v.match, 160),
      company: str(v.company, 120),
      role: str(v.role, 160),
      status: oneOf(v.status, ALL_STATUSES),
      endedAtRound: str(v.endedAtRound, 120),
      source: oneOf(v.source, SOURCES),
      appliedOn: day(v.appliedOn),
      jdUrl: url(v.jdUrl),
      location: str(v.location, 160),
      workMode: oneOf(v.workMode, WORK),
      salaryMin: num(v.salaryMin),
      salaryMax: num(v.salaryMax),
      nextAction: str(v.nextAction, 200),
      nextActionOn: day(v.nextActionOn),
      note: str(v.note, 2000),
      roundKind: oneOf(v.roundKind, KINDS),
      roundOn: day(v.roundOn),
      roundTime: /^\d{2}:\d{2}$/.test(str(v.roundTime, 5)) ? str(v.roundTime, 5) : '',
      roundTitle: str(v.roundTitle, 160),
      roundOutcome: oneOf(v.roundOutcome, ['pending', 'passed', 'failed'] as const),
      targetTitle: str(v.targetTitle, 120),
      locations: strs(v.locations),
      workModes: strs(v.workModes).filter((m): m is WorkMode => WORK.includes(m as WorkMode)),
      stack: strs(v.stack),
      mustHaves: strs(v.mustHaves),
      dealBreakers: strs(v.dealBreakers),
      offerBase: num(v.offerBase),
      offerBonus: num(v.offerBonus),
      offerStock: num(v.offerStock),
      offerJoining: num(v.offerJoining),
      offerDeadline: day(v.offerDeadline),
      offerDecision: oneOf(v.offerDecision, Object.keys(DECISION) as Decision[]),
    },
  ];
}

export function asPlan(v: unknown): Plan | undefined {
  if (!isObj(v)) return undefined;
  if (v.inScope === false) return { inScope: false, reply: str(v.reply, 600) || OUT_OF_SCOPE, actions: [] };
  const actions = (Array.isArray(v.actions) ? v.actions.flatMap(action) : []).slice(0, 8);
  return { inScope: true, reply: str(v.reply, 1200), actions };
}
