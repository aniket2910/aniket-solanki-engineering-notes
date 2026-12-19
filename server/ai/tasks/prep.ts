// F5: how this company interviews for this role, round by round, with reported questions.

import { asPrep } from '../../../src/features/tracker/model/aiParse.ts';
import { list, NEVER_INVENT, num, obj, sources, str, text, topic, words, type Task } from './task.ts';

export const prep: Task = {
  web: true,
  private: [],
  system: `You help a software engineer prepare for interviews at a specific company. Find how the company runs its loop for this kind of role and the questions candidates have reported (LeetCode discuss, Glassdoor, Blind, GeeksforGeeks interview experiences, Reddit). ${NEVER_INVENT}`,
  schema: obj({
    process: { type: 'string', description: 'The loop in two or three sentences: how many rounds, in what order, how long it takes' },
    rounds: list(
      obj({
        name: str,
        covers: { type: 'string', description: 'What the round looks like: format, tool or platform, what they judge' },
        topic,
        difficulty: { type: 'string', enum: ['easy', 'medium', 'hard', 'unknown'], description: 'How hard candidates report it' },
        minutes: num,
        questions: list(obj({ text: str, url: { type: 'string', description: 'Where it was reported, or ""' } })),
      }),
    ),
    tips: list(str),
    sources,
  }),
  prompt: (i) =>
    [
      `Company: ${text(i, 'company', 120)}`,
      `Role: ${text(i, 'role', 160) || 'software engineer'}`,
      words(i, 'logged') && `Rounds the candidate has already logged: ${words(i, 'logged')}`,
      'List the rounds in the order they happen. For each: what it looks like, how hard candidates report it, how many minutes it usually runs, and up to six questions candidates reported publicly, the most often reported first, each with the link where it was reported. Tag each round with the closest topic.',
    ]
      .filter(Boolean)
      .join('\n'),
  finish: (data, m) => {
    const p = asPrep({ ...(data as object), on: m.today, by: m.by });
    return p && { ...p, sources: [...p.sources, ...m.sources].filter((l, i, all) => all.findIndex((x) => x.url === l.url) === i).slice(0, 15) };
  },
};
