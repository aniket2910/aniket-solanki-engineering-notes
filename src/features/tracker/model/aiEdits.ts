// Where AI results land in the document, and how a draft or research becomes application fields.
// Each is applied only when you press a button: AI output never changes your data on its own.

import type { Debrief, Prep, QuickDraft, Research, Review } from './aiTypes.ts';
import { newId } from './empty.ts';
import type { Application, Round, TrackerData } from './types.ts';

type Edit = (d: TrackerData) => TrackerData;

const onApp = (id: string, change: (a: Application) => Application): Edit => (d) => ({
  ...d,
  applications: d.applications.map((a) => (a.id === id ? { ...change(a), updatedAt: new Date().toISOString() } : a)),
});

export const setResearch = (appId: string, research: Research | undefined): Edit => onApp(appId, (a) => ({ ...a, research }));
export const setPrep = (appId: string, prep: Prep | undefined): Edit => onApp(appId, (a) => ({ ...a, prep }));
export const setReview = (appId: string, roundId: string, review: Review | undefined): Edit =>
  onApp(appId, (a) => ({ ...a, rounds: a.rounds.map((r) => (r.id === roundId ? { ...r, review } : r)) }));

/** A blank application filled from a quick-add draft. Not saved: it opens in the form for you to check. */
export function fromDraft(base: Application, d: QuickDraft): Application {
  return {
    ...base,
    company: d.company,
    role: d.role || base.role,
    source: d.source,
    appliedOn: d.appliedOn ?? base.appliedOn,
    jdUrl: d.jdUrl || base.jdUrl,
    notes: d.notes || base.notes,
    facts: { ...base.facts, location: d.location || base.facts.location, workMode: d.workMode ?? base.facts.workMode, salaryMax: d.salaryMax ?? base.facts.salaryMax },
  };
}

/** Research facts copied into the application, only where you have not filled them in yourself. */
export function factsFromResearch(a: Application, r: Research): Application['facts'] {
  const f = a.facts;
  return {
    ...f,
    salaryMin: f.salaryMin ?? r.facts.salaryMin,
    salaryMax: f.salaryMax ?? r.facts.salaryMax,
    location: f.location || r.facts.location || '',
    workMode: f.workMode ?? r.facts.workMode,
    size: f.size ?? r.facts.size,
    stack: f.stack.length ? f.stack : r.facts.stack,
  };
}

/** How many empty facts the research could fill. */
export const fillable = (a: Application, r: Research) => {
  const next = factsFromResearch(a, r);
  return (['salaryMin', 'salaryMax', 'location', 'workMode', 'size'] as const).filter((k) => next[k] !== a.facts[k]).length + (next.stack !== a.facts.stack ? 1 : 0);
};

const add = (mine: string, theirs: string) => (mine.trim() && theirs ? `${mine.trim()}\n\n${theirs}` : mine || theirs);

/** A debrief merged into the round being edited: new questions after yours, text after yours,
 *  and how it went only where you have not said. Not saved until you press Save. */
export function fromDebrief(r: Round, d: Debrief): Round {
  const have = new Set(r.questions.map((q) => q.text.trim().toLowerCase()));
  const fresh = d.questions.filter((q) => !have.has(q.text.trim().toLowerCase())).map((q) => ({ id: newId(), ...q }));
  return {
    ...r,
    questions: [...r.questions.filter((q) => q.text.trim()), ...fresh],
    went: r.went ?? d.went,
    outcome: r.outcome === 'pending' ? d.outcome : r.outcome,
    feedback: add(r.feedback, d.feedback),
    reflection: add(r.reflection, d.reflection),
  };
}
