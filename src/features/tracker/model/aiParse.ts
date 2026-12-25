// Cleans AI results into the tracker's shapes. Used twice: on the server, for what a model
// returned, and in validate.ts, for what an imported file holds. Unknown shapes become undefined.

import type { Debrief, Difficulty, Link, Prep, PrepRound, QuickDraft, Research, Review } from './aiTypes.ts';
import { TOPIC } from './rounds.ts';
import type { CompanySize, Source, Topic, Went, WorkMode } from './types.ts';

export type Obj = Record<string, unknown>;
export const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
export const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const strs = (v: unknown, n = 12) => (Array.isArray(v) ? v.map((x) => str(x, 400)).filter(Boolean).slice(0, n) : []);
export const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : undefined);
export const oneOf = <T extends string>(v: unknown, all: readonly T[]) => (all.includes(v as T) ? (v as T) : undefined);
const topic = (v: unknown): Topic => (typeof v === 'string' && v in TOPIC ? (v as Topic) : 'other');
export const httpUrl = (v: unknown) => (typeof v === 'string' && /^https?:\/\/\S+$/.test(v.trim()) ? v.trim() : undefined);

const WORK: WorkMode[] = ['remote', 'hybrid', 'onsite'];
const SIZE: CompanySize[] = ['startup', 'scaleup', 'enterprise'];
const WENT: Went[] = ['strong', 'ok', 'weak'];
const LEVELS: Difficulty[] = ['easy', 'medium', 'hard'];
const SOURCES: Source[] = ['referral', 'linkedin', 'career-page', 'recruiter', 'job-board', 'other'];

export function links(v: unknown): Link[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  return v.flatMap((x) => {
    const url = isObj(x) ? httpUrl(x.url) : undefined;
    if (!url || seen.has(url)) return [];
    seen.add(url);
    return [{ title: str((x as Obj).title, 200) || new URL(url).hostname, url }];
  }).slice(0, 15);
}

const made = (v: Obj) => ({ on: str(v.on, 10) || new Date().toISOString().slice(0, 10), by: str(v.by, 80) });

export function asResearch(v: unknown): Research | undefined {
  if (!isObj(v)) return undefined;
  const f = isObj(v.facts) ? v.facts : {};
  return {
    ...made(v),
    summary: str(v.summary),
    culture: str(v.culture),
    salary: str(v.salary),
    locations: strs(v.locations),
    size: str(v.size, 200),
    news: strs(v.news, 6),
    facts: { salaryMin: num(f.salaryMin), salaryMax: num(f.salaryMax), location: str(f.location, 200) || undefined, workMode: oneOf(f.workMode, WORK), size: oneOf(f.size, SIZE), stack: strs(f.stack, 20) },
    fitNote: str(v.fitNote),
    sources: links(v.sources),
  };
}

const prepRound = (v: unknown): PrepRound[] =>
  isObj(v) && str(v.name)
    ? [{ name: str(v.name, 120), covers: str(v.covers), topic: topic(v.topic), difficulty: oneOf(v.difficulty, LEVELS), minutes: num(v.minutes), questions: (Array.isArray(v.questions) ? v.questions : []).flatMap((q) => (isObj(q) && str(q.text) ? [{ text: str(q.text, 400), url: httpUrl(q.url) }] : [])).slice(0, 12) }]
    : [];

export function asPrep(v: unknown): Prep | undefined {
  if (!isObj(v)) return undefined;
  return { ...made(v), process: str(v.process), rounds: (Array.isArray(v.rounds) ? v.rounds.flatMap(prepRound) : []).slice(0, 10), tips: strs(v.tips, 8), sources: links(v.sources) };
}

export function asReview(v: unknown): Review | undefined {
  if (!isObj(v)) return undefined;
  const revise = (Array.isArray(v.revise) ? v.revise : []).flatMap((r) => (isObj(r) && str(r.what) ? [{ topic: topic(r.topic), what: str(r.what, 400) }] : []));
  return { ...made(v), strengths: strs(v.strengths, 8), gaps: strs(v.gaps, 8), revise: revise.slice(0, 8) };
}

export function asDraft(v: unknown): QuickDraft | undefined {
  if (!isObj(v) || !str(v.company)) return undefined;
  const day = str(v.appliedOn, 10);
  return {
    company: str(v.company, 120),
    role: str(v.role, 160),
    source: oneOf(v.source, SOURCES) ?? 'other',
    appliedOn: /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : undefined,
    jdUrl: httpUrl(v.jdUrl) ?? '',
    location: str(v.location, 160),
    workMode: oneOf(v.workMode, WORK),
    salaryMax: num(v.salaryMax),
    notes: str(v.notes),
  };
}

export function asDebrief(v: unknown): Debrief | undefined {
  if (!isObj(v)) return undefined;
  const questions = (Array.isArray(v.questions) ? v.questions : []).flatMap((q) => (isObj(q) && str(q.text) ? [{ text: str(q.text, 400), topic: topic(q.topic), went: oneOf(q.went, WENT) }] : []));
  return { questions: questions.slice(0, 20), went: oneOf(v.went, WENT), outcome: oneOf(v.outcome, ['passed', 'failed'] as const) ?? 'pending', feedback: str(v.feedback), reflection: str(v.reflection) };
}
