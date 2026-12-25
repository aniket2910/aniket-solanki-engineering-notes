// I20: a job link (or its pasted text) and your bullets in; the bullets to use, in order, with
// why, what the posting requires and whether you show it, the gaps, and a summary out.

import { asTailor } from '../../../src/features/tracker/model/tailor.ts';
import { LANES } from '../../../src/features/tracker/model/lanes.ts';
import { jobText } from '../../scout/feeds/jobText.ts';
import { fetchPage } from '../fetchPage.ts';
import { list, obj, oneOf, str, text, type Input, type Task } from './task.ts';
import { BULLET_RULES, LANE_HELP } from './resumeRules.ts';

const MIN_READ = 400;

export const tailor: Task = {
  web: true,
  private: [],
  prepare: async (i: Input) => {
    if (text(i, 'jdText', 20000).length >= MIN_READ) return { ...i, read: 'pasted' };
    const url = text(i, 'jdUrl', 600);
    const page = url ? (await jobText(url, text(i, 'jdBoard', 100))) || (await fetchPage(url)) : '';
    return page.length >= MIN_READ ? { ...i, jdText: page, read: 'page' } : { ...i, read: url ? 'web' : 'none' };
  },
  system: [
    'You tailor a software engineer\'s one-page resume to one job posting, from bullets they already wrote.',
    'Read the posting: company, role title, and the must-have qualifications (at most 10, the ones a screener checks first). For each, say whether the bullets show it.',
    'Pick the bullets that best prove what the posting asks for, most relevant first, at most 8, by their #number, each with a short reason. Pick the lane the posting is closest to.',
    'gaps: must-haves no bullet shows. They stay off the resume; never stretch a bullet to cover one.',
    'summary: two or three sentences for the top of the resume, built only from facts in the bullets and their own summaries, using the posting\'s words where they are true.',
    BULLET_RULES,
    LANE_HELP,
  ].join(' '),
  schema: obj({
    company: str,
    role: str,
    lane: oneOf(Object.keys(LANES)),
    mustHaves: list(obj({ text: str, covered: { type: 'boolean' } })),
    picks: list(obj({ ref: str, why: str })),
    gaps: list(str),
    summary: str,
  }),
  prompt: (i) =>
    [
      text(i, 'jdText', 12000)
        ? `The posting${text(i, 'jdUrl', 600) ? ` (${text(i, 'jdUrl', 600)})` : ''}:\n${text(i, 'jdText', 12000)}`
        : `The posting is at ${text(i, 'jdUrl', 600) || '(no link)'}. Read it if you can browse; if you cannot, say so in summary and pick nothing.`,
      `Their bullets:\n${text(i, 'bullets', 12000) || '(none)'}`,
      text(i, 'summaries', 3000) && `Their own summaries:\n${text(i, 'summaries', 3000)}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  finish: (data, _m, i) => {
    const refs = Array.isArray(i.refs) ? i.refs.filter((r): r is string => typeof r === 'string') : [];
    const read = i.read === 'page' || i.read === 'pasted' || i.read === 'web' ? i.read : 'none';
    return asTailor(data, refs, read);
  },
};
