// I13: the guided debrief. It asks about a round one thing at a time, keeping a draft from what you say.

import { newId } from './empty.ts';
import { ROUND_KIND, TOPIC } from './rounds.ts';
import type { Question, Round, RoundKind, Topic, Went } from './roundTypes.ts';

export interface DraftQuestion {
  text: string;
  topic: Topic;
  answer: string;
  went?: Went;
}

export interface DebriefDraft {
  kind?: RoundKind;
  on?: string;
  minutes?: number;
  plannedMinutes?: number;
  questions: DraftQuestion[];
  went?: Went;
  outcome: Round['outcome'];
  feedback: string;
  reflection: string;
}
/** One answer from the model: the next question to ask, and the draft so far. */
export interface DebriefTurn {
  ask: string;
  done: boolean;
  draft: DebriefDraft;
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const mins = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 24 * 60 ? Math.round(v) : undefined);
const went = (v: unknown): Went | undefined => (v === 'strong' || v === 'ok' || v === 'weak' ? v : undefined);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The draft a round already has: a debrief of a logged round starts from what is logged. */
export function draftOf(r: Round): DebriefDraft {
  return {
    kind: r.kind,
    on: r.on,
    minutes: r.minutes,
    plannedMinutes: r.plannedMinutes,
    questions: r.questions.map((q) => ({ text: q.text, topic: q.topic, answer: q.answer ?? '', went: q.went })),
    went: r.went,
    outcome: r.outcome,
    feedback: r.feedback,
    reflection: r.reflection,
  };
}

export function asDraft(v: unknown): DebriefDraft {
  const d = isObj(v) ? v : {};
  const questions = (Array.isArray(d.questions) ? d.questions : []).flatMap((q) =>
    isObj(q) && str(q.text) ? [{ text: str(q.text, 400), topic: typeof q.topic === 'string' && q.topic in TOPIC ? (q.topic as Topic) : 'other', answer: str(q.answer, 1200), went: went(q.went) }] : [],
  );
  return {
    kind: typeof d.kind === 'string' && d.kind in ROUND_KIND ? (d.kind as RoundKind) : undefined,
    on: DAY.test(str(d.on, 10)) ? str(d.on, 10) : undefined,
    minutes: mins(d.minutes),
    plannedMinutes: mins(d.plannedMinutes),
    questions: questions.slice(0, 20),
    went: went(d.went),
    outcome: d.outcome === 'passed' || d.outcome === 'failed' ? d.outcome : 'pending',
    feedback: str(d.feedback),
    reflection: str(d.reflection),
  };
}

export function asDebriefTurn(v: unknown): DebriefTurn | undefined {
  if (!isObj(v)) return undefined;
  return { ask: str(v.ask, 600), done: v.done === true, draft: asDraft(v.draft) };
}

/** The new draft over the old one: nothing you already said is lost if the model drops it. */
export function mergeDraft(old: DebriefDraft, next: DebriefDraft): DebriefDraft {
  const key = (q: DraftQuestion) => q.text.trim().toLowerCase();
  const fresh = new Map(next.questions.map((q) => [key(q), q]));
  const kept = old.questions.map((q) => {
    const n = fresh.get(key(q));
    fresh.delete(key(q));
    return n ? { ...n, answer: n.answer || q.answer, went: n.went ?? q.went } : q;
  });
  return {
    kind: next.kind ?? old.kind,
    on: next.on ?? old.on,
    minutes: next.minutes ?? old.minutes,
    plannedMinutes: next.plannedMinutes ?? old.plannedMinutes,
    questions: [...kept, ...fresh.values()].slice(0, 20),
    went: next.went ?? old.went,
    outcome: next.outcome !== 'pending' ? next.outcome : old.outcome,
    feedback: next.feedback || old.feedback,
    reflection: next.reflection || old.reflection,
  };
}

/** What the debrief still has to ask about, in the order a coach would ask it. */
export function missingOf(d: DebriefDraft): string[] {
  return [
    !d.kind && 'which round it was',
    !d.on && 'the date',
    !d.minutes && 'how long it ran (and how long it was planned for)',
    !d.questions.length && 'the questions they asked',
    d.questions.some((q) => !q.answer) && 'what was answered to each question',
    d.questions.some((q) => !q.went) && 'how each question went',
    !d.feedback && 'anything the interviewer or HR said',
    !d.reflection && !d.went && 'how they feel it went',
  ].filter((x): x is string => !!x);
}

/** The draft written onto the round it debriefs. */
export function roundFrom(base: Round, d: DebriefDraft): Round {
  const old = new Map(base.questions.map((q) => [q.text.trim().toLowerCase(), q]));
  const questions: Question[] = d.questions.map((q) => ({ id: old.get(q.text.trim().toLowerCase())?.id ?? newId(), text: q.text, topic: q.topic, answer: q.answer || undefined, went: q.went }));
  const title = d.kind && d.kind !== base.kind ? '' : base.title;
  return { ...base, title, kind: d.kind ?? base.kind, on: d.on ?? base.on, minutes: d.minutes, plannedMinutes: d.plannedMinutes, questions, went: d.went, outcome: d.outcome, feedback: d.feedback, reflection: d.reflection };
}
