// I8: the assistant. Your words plus a compact list of your applications in; a reply and typed
// actions out. Nothing is changed here: the app previews each action and you confirm.

import { asPlan } from '../../../src/features/tracker/model/assistantParse.ts';
import { ACTION_TYPES } from '../../../src/features/tracker/model/assistantTypes.ts';
import { DECISION } from '../../../src/features/tracker/model/offer.ts';
import { ROUND_KIND } from '../../../src/features/tracker/model/rounds.ts';
import { ALL_STATUSES } from '../../../src/features/tracker/model/status.ts';
import { list, num, obj, str, text, type Task } from './task.ts';

const maybe = (values: string[]) => ({ type: 'string', enum: ['', ...values] });
const day = { type: 'string', description: 'YYYY-MM-DD, or ""' };
const words = list(str);

const ACTION = obj({
  type: { type: 'string', enum: ACTION_TYPES },
  match: { type: 'string', description: 'For anything but create_application and set_target: "#n" from the list, or the company name' },
  company: str,
  role: str,
  status: maybe(ALL_STATUSES),
  endedAtRound: str,
  source: maybe(['referral', 'linkedin', 'career-page', 'recruiter', 'job-board', 'other']),
  appliedOn: day,
  jdUrl: str,
  location: str,
  workMode: maybe(['remote', 'hybrid', 'onsite']),
  salaryMin: num,
  salaryMax: num,
  nextAction: str,
  nextActionOn: day,
  note: str,
  roundKind: maybe(Object.keys(ROUND_KIND)),
  roundOn: day,
  roundTime: { type: 'string', description: 'HH:MM, or ""' },
  roundTitle: str,
  roundOutcome: maybe(['pending', 'passed', 'failed']),
  targetTitle: str,
  locations: words,
  workModes: words,
  stack: words,
  mustHaves: words,
  dealBreakers: words,
  offerBase: num,
  offerBonus: num,
  offerStock: num,
  offerJoining: num,
  offerDeadline: day,
  offerDecision: maybe(Object.keys(DECISION)),
});

const SYSTEM = [
  'You are the assistant inside a personal job-search tracker. The user talks; you turn what they say into actions on their records.',
  'Actions: create_application (a new opening they applied to or want to), move_application (change its status), update_application (role, link, location, pay, next step), add_note, log_round (an interview round, scheduled or done), set_target (what they want this year: role title, pay in yearly amounts, locations, work modes, stack, must-haves, deal-breakers), set_offer (an offer and its yearly figures: base, bonus, stock a year, a one-time joining bonus, the reply-by date, and offerDecision when they negotiate, accept or decline; leave figures they did not give empty).',
  'Amounts are whole numbers in the currency of their target: 36 lakh is 3600000, 1.2 crore is 12000000. A figure shown as [amount] was hidden for privacy: leave it empty and say they can add the figures in the Offer panel on the application.',
  'When they say they moved to the next round without naming its type, log_round with roundKind "": the tracker takes the next round from the company\'s expected process.',
  'Use only what the user said. Leave unknown fields empty ("" or null or []). Dates are YYYY-MM-DD, relative to today.',
  'To point at an existing application, set match to its "#n" from the list. If it could be more than one, or none fits, ask in reply and return no actions.',
  'If the message is not about their job search, interviews, career or resume, set inScope to false, reply with one polite sentence, and return no actions.',
  'Keep reply to one or two short sentences: say what you will do, or ask the one thing you need.',
].join('\n');

export const assistant: Task = {
  web: false,
  guard: true,
  private: ['text', 'history'],
  system: SYSTEM,
  schema: obj({ inScope: { type: 'boolean' }, reply: str, actions: list(ACTION) }),
  prompt: (i) =>
    [
      `Today is ${text(i, 'today', 10)}.`,
      `Their applications (newest first):\n${text(i, 'apps', 6000) || '(none yet)'}`,
      `Their targets this year: ${text(i, 'targets', 600) || '(none)'}`,
      text(i, 'history', 3000) && `The conversation so far:\n${text(i, 'history', 3000)}`,
      `They say:\n${text(i, 'text', 3000)}`,
    ].filter(Boolean).join('\n\n'),
  finish: (data) => asPlan(data),
};
