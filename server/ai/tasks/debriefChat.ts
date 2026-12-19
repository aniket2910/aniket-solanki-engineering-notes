// I13: the guided debrief. Each turn: what you just said, the draft of the round so far, and the
// one thing to ask next. It asks only for what is still missing.

import { asDebriefTurn, missingOf, type DebriefDraft } from '../../../src/features/tracker/model/debriefChat.ts';
import { ROUND_KIND } from '../../../src/features/tracker/model/rounds.ts';
import { list, num, obj, oneOf, str, text, topic, type Task } from './task.ts';

const went = oneOf(['strong', 'ok', 'weak', 'unknown']);
const kind = oneOf([...Object.keys(ROUND_KIND), 'unknown']);

export const debriefChat: Task = {
  web: false,
  private: ['text', 'history'],
  system: [
    'You debrief a candidate right after one interview round, the way a good coach would, and keep a structured draft of the round as they talk.',
    'Fold everything they just said into the draft: the round type, the date (YYYY-MM-DD, resolved against today), how many minutes it ran and how many it was planned for, each question or task they were asked with what they answered and how that one went, what the interviewer or HR told them (feedback), and their own feelings and takeaways in the first person (reflection).',
    'Then ask ONE short, warm question about the most important thing still missing, in the order listed as missing. Never ask about something already in the draft. If they say they do not know, do not remember or want to skip, leave it empty and move on.',
    'Set done to true when nothing important is missing or they say they are finished; then ask is a one-line wrap-up telling them to save the round.',
    'The text is a speech transcript: fix obvious mis-hearings of technical words, but never invent questions, answers, feedback or results. outcome is "passed" or "failed" only if they heard back. Use "unknown" or null for anything not said.',
  ].join(' '),
  schema: obj({
    ask: str,
    done: { type: 'boolean' },
    draft: obj({ kind, on: str, minutes: num, plannedMinutes: num, questions: list(obj({ text: str, topic, answer: str, went })), went, outcome: oneOf(['pending', 'passed', 'failed']), feedback: str, reflection: str }),
  }),
  prompt: (i) => {
    const draft = (typeof i.draft === 'object' && i.draft ? i.draft : { questions: [], outcome: 'pending', feedback: '', reflection: '' }) as DebriefDraft;
    const missing = missingOf({ ...draft, questions: Array.isArray(draft.questions) ? draft.questions : [] });
    return [
      `Today is ${text(i, 'today', 10)}. The application: ${text(i, 'company', 120)}${text(i, 'role', 160) ? `, ${text(i, 'role', 160)}` : ''}.`,
      `The draft so far:\n${JSON.stringify(draft).slice(0, 8000)}`,
      `Still missing: ${missing.length ? missing.join('; ') : 'nothing important'}.`,
      text(i, 'history', 4000) && `The conversation so far:\n${text(i, 'history', 4000)}`,
      `They just said:\n${text(i, 'text', 6000)}`,
    ]
      .filter(Boolean)
      .join('\n\n');
  },
  finish: (data) => asDebriefTurn(data),
};
