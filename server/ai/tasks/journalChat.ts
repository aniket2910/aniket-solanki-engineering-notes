// I18: the journal by talking. Each turn folds what was said into a draft entry and asks for
// the one thing still missing, so every entry ends up with an outcome, a number and the how.

import { asWinTurn, blankWin, missingWin, type WinDraft } from '../../../src/features/tracker/model/journalChat.ts';
import { LANES, WIN_KIND } from '../../../src/features/tracker/model/lanes.ts';
import { list, num, obj, oneOf, str, text, words, type Task } from './task.ts';
import { BULLET_RULES, LANE_HELP } from './resumeRules.ts';

export const journalChat: Task = {
  web: false,
  private: ['text', 'history'],
  system: [
    'You help a software engineer keep a career journal, one entry at a time, so each entry can later become a resume bullet.',
    'Fold what they just said into the draft. kind is work for something they did, or promotion, bonus, award or certification for something they got (for those, result says why they got it).',
    'Ask ONE short question about the most important thing still missing, in the order listed as missing: for work, first the outcome, then the number, then the how. Push gently for a real number; if they have none, ask for the scope instead. Never ask about something already in the draft; if they do not know, move on.',
    'When the outcome, number (or scope) and how are known, write bullet and set done to true; ask then says the entry is ready to save. Tag lanes and skills from what they said.',
    BULLET_RULES,
    LANE_HELP,
    'The text may be a speech transcript: fix obvious mis-hearings of technical words.',
  ].join(' '),
  schema: obj({
    ask: str,
    done: { type: 'boolean' },
    draft: obj({
      kind: oneOf(Object.keys(WIN_KIND)),
      year: num,
      role: str,
      title: str,
      situation: str,
      action: str,
      result: str,
      metric: str,
      skills: list(str),
      lanes: list(oneOf(Object.keys(LANES))),
      bullet: str,
    }),
  }),
  prompt: (i) => {
    const draft = { ...blankWin(), ...((typeof i.draft === 'object' && i.draft) || {}) } as WinDraft;
    const missing = missingWin({ ...draft, skills: draft.skills ?? [], lanes: draft.lanes ?? [] });
    return [
      `Today is ${text(i, 'today', 10)}. The journal year on screen: ${text(i, 'year', 4)}.`,
      words(i, 'roles') && `Their roles: ${words(i, 'roles')}`,
      `The draft so far:\n${JSON.stringify(draft).slice(0, 6000)}`,
      `Still missing: ${missing.length ? missing.join('; ') : 'nothing; write the bullet if it is empty'}.`,
      text(i, 'history', 4000) && `The conversation so far:\n${text(i, 'history', 4000)}`,
      `They just said:\n${text(i, 'text', 6000)}`,
    ]
      .filter(Boolean)
      .join('\n\n');
  },
  finish: (data) => asWinTurn(data),
};
