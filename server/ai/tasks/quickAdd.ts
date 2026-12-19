// F3: one sentence in, a draft application out. The app shows it in the form; you save it.

import { asDraft } from '../../../src/features/tracker/model/aiParse.ts';
import { num, obj, oneOf, str, text, type Task } from './task.ts';

export const quickAdd: Task = {
  web: false,
  private: ['text'],
  system: 'You turn a short note about a job application into structured fields. Use only what the note says. Leave a field empty ("" or null) when the note does not say it.',
  schema: obj({
    company: str,
    role: str,
    source: oneOf(['referral', 'linkedin', 'career-page', 'recruiter', 'job-board', 'other']),
    appliedOn: { type: 'string', description: 'YYYY-MM-DD, or "" if not said' },
    jdUrl: str,
    location: str,
    workMode: oneOf(['remote', 'hybrid', 'onsite', 'unknown']),
    salaryMax: num,
    notes: { type: 'string', description: 'Anything else worth keeping, in a sentence or two' },
  }),
  prompt: (i) => `Today is ${text(i, 'today', 10)}. "Today" or "yesterday" in the note are relative to that.\n\nThe note:\n${text(i, 'text', 4000)}`,
  finish: (data) => asDraft(data),
};
