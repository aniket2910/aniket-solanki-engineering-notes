// Me → Answers: your own interview answers, as pure functions on the tracker document.

import { isoToday, newId } from '../../tracker/model/empty.ts';
import type { Answer, AnswerTopic } from '../../tracker/model/journalTypes.ts';
import type { TrackerData } from '../../tracker/model/types.ts';

type Edit = (d: TrackerData) => TrackerData;

/** The topics in interview order, with a short hint of what goes in each. */
export const TOPICS: { id: AnswerTopic; label: string; hint: string }[] = [
  { id: 'intro', label: 'Introduction', hint: 'Tell me about yourself, your product, your stack.' },
  { id: 'gap', label: 'Why leaving and gaps', hint: 'Why you are looking, career gaps, the follow-ups.' },
  { id: 'resume', label: 'Resume bullets', hint: 'Each bullet as a spoken answer, with its cross-questions.' },
  { id: 'behavioral', label: 'Behavioral', hint: 'Your STAR stories: conflict, failure, ownership.' },
  { id: 'hr', label: 'HR call', hint: 'Notice period, remote work, why this company.' },
  { id: 'salary', label: 'Salary', hint: 'Your numbers and what you say when pushed.' },
  { id: 'ask', label: 'Questions to ask', hint: 'What you ask each interviewer at the end.' },
  { id: 'other', label: 'Other', hint: 'Anything else.' },
];

export const TOPIC_LABEL = Object.fromEntries(TOPICS.map((t) => [t.id, t.label])) as Record<AnswerTopic, string>;

export const isTopic = (v: unknown): v is AnswerTopic => typeof v === 'string' && v in TOPIC_LABEL;

export const blankAnswer = (topic: AnswerTopic = 'intro', applicationId?: string): Answer => ({ id: newId(), topic, question: '', also: [], answer: '', applicationId, updatedOn: isoToday() });

const qKey = (s: string) => s.trim().toLowerCase();

/** Generic answers: the ones you give anywhere, shown in Me. */
export const genericAnswers = (all: Answer[]) => all.filter((a) => !a.applicationId);

/** The answers tailored for one application, shown on it. */
export const answersFor = (all: Answer[], applicationId: string) => all.filter((a) => a.applicationId === applicationId);

/** The generic answer a tailored one adapts: the generic answer to the same question. */
export const baseOf = (all: Answer[], a: Answer) => (a.applicationId ? genericAnswers(all).find((g) => qKey(g.question) === qKey(a.question)) : undefined);

/** The company versions of a generic answer. */
export const tailoredOf = (all: Answer[], g: Answer) => all.filter((a) => a.applicationId && qKey(a.question) === qKey(g.question));

/** A tailored copy of a generic answer, to edit for one application. */
export const tailorFrom = (g: Answer, applicationId: string): Answer => ({ ...g, id: newId(), applicationId, updatedOn: isoToday() });

export const saveAnswer = (a: Answer): Edit => (d) => {
  const item = { ...a, question: a.question.trim(), updatedOn: isoToday() };
  const exists = d.answers.some((x) => x.id === a.id);
  return { ...d, answers: exists ? d.answers.map((x) => (x.id === a.id ? item : x)) : [...d.answers, item] };
};

export const removeAnswer = (id: string): Edit => (d) => ({ ...d, answers: d.answers.filter((a) => a.id !== id) });

/** Answers for one topic (or all), in the order they were added. */
export const answersIn = (all: Answer[], topic: AnswerTopic | 'all') => (topic === 'all' ? all : all.filter((a) => a.topic === topic));

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Reads answers from a stored document; older documents have none. */
export function parseAnswers(v: unknown): Answer[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((o): o is Obj => isObj(o) && typeof o.id === 'string' && typeof o.question === 'string')
    .map((o) => ({
      id: str(o.id),
      topic: isTopic(o.topic) ? o.topic : 'other',
      question: str(o.question),
      also: Array.isArray(o.also) ? o.also.filter((x): x is string => typeof x === 'string') : [],
      answer: str(o.answer),
      storyId: typeof o.storyId === 'string' && o.storyId ? o.storyId : undefined,
      applicationId: typeof o.applicationId === 'string' && o.applicationId ? o.applicationId : undefined,
      updatedOn: str(o.updatedOn) || isoToday(),
    }));
}
