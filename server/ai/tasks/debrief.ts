// G2: a debrief you spoke (or typed) right after a round becomes a round log to check and save.

import { asDebrief } from '../../../src/features/tracker/model/aiParse.ts';
import { list, obj, oneOf, str, text, topic, type Task } from './task.ts';

const went = oneOf(['strong', 'ok', 'weak', 'unknown']);

export const debrief: Task = {
  web: false,
  private: ['transcript'],
  system: [
    'You turn a candidate\'s spoken debrief of one interview round into structured notes.',
    'The text is a rough speech transcript: fix obvious mis-hearings of technical words, but never add questions, feedback or results that were not said.',
    'questions: each distinct question or task they were asked, written as a short clear question, tagged with the closest topic, and how that one went if they said ("unknown" if not).',
    'went: how the round went overall in their own judgement, or "unknown". outcome: "passed" or "failed" only if they said they heard back, otherwise "pending".',
    'feedback: only what the interviewer or company said to them. reflection: their own takeaways, what to do differently and what to revise, in the first person, as short plain sentences.',
  ].join(' '),
  schema: obj({ questions: list(obj({ text: str, topic, went })), went, outcome: oneOf(['pending', 'passed', 'failed']), feedback: str, reflection: str }),
  prompt: (i) => [`Round type: ${text(i, 'kind', 40) || 'not given'}.`, `The debrief:\n${text(i, 'transcript', 12000)}`].join('\n\n'),
  finish: (data) => asDebrief(data),
};
