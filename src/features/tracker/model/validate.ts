// Checks that a JSON document really is tracker data before it is saved or imported,
// and fills in fields added after the file was written.

import { asOffer } from './offer.ts';
import { asPrep, asResearch, asReview } from './aiParse.ts';
import { emptyFacts, emptyTracker } from './empty.ts';
import { parseJournal } from './validateJournal.ts';
import { asWeeklyRead, type WeeklyRead } from './weeklyRead.ts';
import { ROUND_KIND, TOPIC } from './rounds.ts';
import { ALL_STATUSES } from './status.ts';
import type { Application, Question, Round, Target, TrackerData } from './types.ts';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const strings = (v: unknown) => (Array.isArray(v) ? v.filter(isStr) : []);

function target(v: unknown): Target | null {
  if (!isObj(v) || !isStr(v.id) || !isStr(v.title) || typeof v.year !== 'number') return null;
  const t = v as unknown as Target;
  return {
    ...t,
    currency: isStr(t.currency) ? t.currency : 'INR',
    locations: strings(t.locations),
    workModes: strings(t.workModes) as Target['workModes'],
    sizes: strings(t.sizes) as Target['sizes'],
    stack: strings(t.stack),
    cultureWants: strings(t.cultureWants),
    dealBreakers: strings(t.dealBreakers),
    mustHaves: strings(t.mustHaves),
    notes: isStr(t.notes) ? t.notes : '',
  };
}

const question = (v: unknown): Question | null =>
  isObj(v) && isStr(v.id) && isStr(v.text) ? { ...(v as unknown as Question), answer: isStr(v.answer) && v.answer ? v.answer : undefined, topic: isStr(v.topic) && v.topic in TOPIC ? (v.topic as Question['topic']) : 'other' } : null;

function round(v: unknown): Round | null {
  if (!isObj(v) || !isStr(v.id) || !isStr(v.on)) return null;
  const r = v as unknown as Round;
  const text = (x: unknown) => (isStr(x) ? x : '');
  const mins = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? Math.round(x) : undefined);
  const outcome = r.outcome === 'passed' || r.outcome === 'failed' ? r.outcome : 'pending';
  const questions = Array.isArray(r.questions) ? r.questions.map(question).filter((q): q is Question => q !== null) : [];
  return { ...r, kind: isStr(r.kind) && r.kind in ROUND_KIND ? r.kind : 'other', title: text(r.title), time: text(r.time), interviewer: text(r.interviewer), feedback: text(r.feedback), reflection: text(r.reflection), minutes: mins(r.minutes), plannedMinutes: mins(r.plannedMinutes), outcome, questions, review: asReview(r.review) };
}

function application(v: unknown): Application | null {
  if (!isObj(v) || !isStr(v.id) || !isStr(v.company)) return null;
  // Older files stored a year on each application; the year now comes from its dates.
  const { year: _year, ...a } = v as unknown as Application & { year?: number };
  if (!ALL_STATUSES.includes(a.status)) return null;
  const facts = isObj(a.facts) ? { ...emptyFacts(), ...a.facts, stack: strings(a.facts.stack) } : emptyFacts();
  const now = new Date().toISOString();
  return {
    ...a,
    role: isStr(a.role) ? a.role : '',
    jdUrl: isStr(a.jdUrl) ? a.jdUrl : '',
    jdText: isStr(a.jdText) ? a.jdText : '',
    resume: isStr(a.resume) ? a.resume : '',
    endedAtRound: isStr(a.endedAtRound) ? a.endedAtRound : '',
    nextAction: isStr(a.nextAction) ? a.nextAction : '',
    notes: isStr(a.notes) ? a.notes : '',
    facts,
    offer: asOffer(a.offer),
    research: asResearch(a.research),
    prep: asPrep(a.prep),
    rounds: Array.isArray(a.rounds) ? a.rounds.map(round).filter((r): r is Round => r !== null) : [],
    events: Array.isArray(a.events) ? a.events.filter((e) => isObj(e) && isStr(e.id) && isStr(e.text)) : [],
    createdAt: isStr(a.createdAt) ? a.createdAt : typeof _year === 'number' ? `${_year}-01-01T00:00:00.000Z` : now,
    updatedAt: isStr(a.updatedAt) ? a.updatedAt : now,
  };
}

/** The cleaned document, or null when the input is not tracker data at all. */
export function parseTracker(input: unknown): TrackerData | null {
  if (!isObj(input) || input.version !== 1 || !Array.isArray(input.applications) || !Array.isArray(input.targets)) return null;
  const base = emptyTracker();
  const targets = input.targets.map(target).filter((t): t is Target => t !== null);
  const applications = input.applications.map(application).filter((a): a is Application => a !== null);
  return {
    ...base,
    rev: typeof input.rev === 'number' ? input.rev : 0,
    onboarded: input.onboarded === true || targets.length > 0 || applications.length > 0,
    ...parseJournal(input),
    targets,
    applications,
    reads: Array.isArray(input.reads) ? input.reads.map(asWeeklyRead).filter((r): r is WeeklyRead => !!r) : [],
    presets: Array.isArray(input.presets) ? (input.presets as TrackerData['presets']).filter((p) => isObj(p) && isObj(p.filter)) : [],
    ghostAfterDays: typeof input.ghostAfterDays === 'number' ? input.ghostAfterDays : base.ghostAfterDays,
  };
}
