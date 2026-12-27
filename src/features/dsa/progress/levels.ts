// Four words for how well you know something, used everywhere you rate yourself. Each one says what
// would happen in an interview, so nobody has to guess what "intermediate" or 7 out of 10 means.

import type { Rating } from './types.ts';

export const LEVELS: { r: Rating; label: string; means: string; next: string }[] = [
  { r: 'again', label: 'Blank', means: "I can't start", next: 'tomorrow' },
  { r: 'shaky', label: 'Rusty', means: 'I know it, but I get stuck', next: 'soon' },
  { r: 'good', label: 'Got this', means: 'I can do it in time', next: 'in a few days' },
  { r: 'easy', label: 'Can teach it', means: 'I can defend every choice', next: 'much later' },
];

const ORDER: Rating[] = LEVELS.map((l) => l.r);
export const rank = (r: Rating) => ORDER.indexOf(r);
export const levelOf = (r: Rating) => LEVELS[rank(r)];
export const isWeak = (r: Rating | null | undefined) => r === 'again' || r === 'shaky';
