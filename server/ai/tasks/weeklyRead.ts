// I24: the weekly read. The year's numbers and this week's rounds in, plus the closest past rounds
// and journal entries from the local index; a short written read of where you stand out.

import { asWeeklyRead } from '../../../src/features/tracker/model/weeklyRead.ts';
import { list, obj, str, text, topic, type Task } from './task.ts';

export const weeklyRead: Task = {
  web: false,
  private: ['stats'],
  recall: { k: 8, kinds: ['round', 'journal', 'note'], query: (i) => `Interview feedback, gaps and weak topics. ${text(i, 'stats', 800)}` },
  system: [
    'You are a candid, encouraging career coach writing a weekly read of a software engineer\'s job search for them, in the second person.',
    'headline: one sentence on the week. standing: two or three sentences on where they stand this year, using the numbers given. patterns: what keeps coming up in interviews and outcomes (topics they struggle with, the round they get stopped at, sources that work), each one sentence with the evidence. next: up to five concrete things to revise or do next week, each tagged with the closest topic, most important first.',
    'Use only the numbers and notes given; if there is too little data, say what to log to make next week\'s read useful. No filler, no em dashes.',
  ].join(' '),
  schema: obj({ headline: str, standing: str, patterns: list(str), next: list(obj({ topic, what: str })) }),
  prompt: (i) =>
    [
      `Week starting ${text(i, 'week', 10)}, year ${text(i, 'year', 4)}.`,
      `The numbers:\n${text(i, 'stats', 4000)}`,
      text(i, 'recalled') && `From their past rounds, journal and notes:\n${text(i, 'recalled', 3000)}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  finish: (data, m, i) => asWeeklyRead({ ...(data as object), week: text(i, 'week', 10), year: Number(text(i, 'year', 4)), on: m.today, by: m.by }),
};
