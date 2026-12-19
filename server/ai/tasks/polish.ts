// F7: one accomplishment rewritten as a sharp resume bullet for a given job description.

import { obj, text, words, type Task } from './task.ts';
import { BULLET_RULES } from './resumeRules.ts';

export const polish: Task = {
  web: false,
  private: ['situation', 'action', 'result'],
  system: `You write resume bullets for software engineers. ${BULLET_RULES} Use words from the job description where they are true.`,
  schema: obj({ bullet: { type: 'string' } }),
  prompt: (i) =>
    [
      `Accomplishment: ${text(i, 'title', 200)}`,
      text(i, 'situation') && `Situation: ${text(i, 'situation')}`,
      text(i, 'action') && `What they did: ${text(i, 'action')}`,
      text(i, 'result') && `Result: ${text(i, 'result')}`,
      text(i, 'metric', 200) && `The number: ${text(i, 'metric', 200)}`,
      words(i, 'skills') && `Skills: ${words(i, 'skills')}`,
      `The job description:\n${text(i, 'jd', 6000) || 'none given; write a strong general bullet'}`,
    ]
      .filter(Boolean)
      .join('\n'),
  finish: (data) => {
    const bullet = typeof (data as { bullet?: unknown })?.bullet === 'string' ? (data as { bullet: string }).bullet.trim().slice(0, 400) : '';
    return bullet ? { bullet } : undefined;
  },
};
