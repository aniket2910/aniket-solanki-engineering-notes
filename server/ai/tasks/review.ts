// F6: after a round, what went well, what did not, and what to revise.

import { asReview } from '../../../src/features/tracker/model/aiParse.ts';
import { list, obj, str, text, topic, type Task } from './task.ts';

type Q = { text?: unknown; topic?: unknown; went?: unknown; answer?: unknown };

export const review: Task = {
  web: false,
  private: ['feedback', 'reflection'],
  recall: {
    k: 6,
    kinds: ['round', 'note'],
    query: (i) => [text(i, 'kind', 40), ...(Array.isArray(i.questions) ? (i.questions as Q[]).map((q) => String(q.text ?? '')) : []), text(i, 'feedback', 400)].join('. '),
  },
  system: 'You are an honest senior interviewer reviewing how a candidate did in one interview round, from their own notes. Be specific and kind. Where their answers are given, judge each answer on its own: was it correct, complete and at the depth the role expects. Name concrete things to revise, each tagged with the closest topic.',
  schema: obj({ strengths: list(str), gaps: list(str), revise: list(obj({ topic, what: str })) }),
  prompt: (i) => {
    const qs = (Array.isArray(i.questions) ? (i.questions as Q[]) : []).slice(0, 20).map((q) => `- ${String(q.text ?? '').slice(0, 300)} (${String(q.topic ?? 'other')}${q.went ? `, went ${String(q.went)}` : ''})${q.answer ? `\n  Their answer: ${String(q.answer).slice(0, 600)}` : ''}`);
    return [
      `Company: ${text(i, 'company', 120)}, role: ${text(i, 'role', 160) || 'not given'}`,
      `Round: ${text(i, 'kind', 40)}${text(i, 'title', 120) ? `, ${text(i, 'title', 120)}` : ''}. Result so far: ${text(i, 'outcome', 20)}.${text(i, 'duration', 80) ? ` It ran ${text(i, 'duration', 80)}.` : ''}`,
      qs.length ? `Questions asked:\n${qs.join('\n')}` : 'No questions were written down.',
      text(i, 'feedback') && `What the company said:\n${text(i, 'feedback')}`,
      text(i, 'reflection') && `The candidate's own reflection:\n${text(i, 'reflection')}`,
      text(i, 'recalled') && `From their past rounds and their own notes (use it to spot repeats, and point to the notes):\n${text(i, 'recalled', 3000)}`,
    ]
      .filter(Boolean)
      .join('\n\n');
  },
  finish: (data, m) => asReview({ ...(data as object), on: m.today, by: m.by }),
};
