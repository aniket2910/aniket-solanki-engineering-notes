// The daily run: at a time you pick, while the app is open. If the app was closed at that time, it
// runs when you next open it that day.

import { isoToday } from '../../tracker/model/empty.ts';
import type { Daily, RunNote } from './types.ts';

export const DEFAULT_TIME = '09:00';
export const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const clock = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export const dayOf = (run: RunNote | undefined) => (run && !Number.isNaN(Date.parse(run.at)) ? isoToday(new Date(run.at)) : '');

/** One run a day: a run you started yourself today counts. */
export const isDue = (daily: Daily | null, last: RunNote | undefined, now = new Date()) =>
  !!daily && clock(now) >= daily.at && daily.lastOn !== isoToday(now) && dayOf(last) !== isoToday(now);

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "6 new, 2 closed, 1 pay change". */
export const changeText = (r: RunNote) =>
  [r.fresh ? `${r.fresh} new` : 'nothing new', r.closed ? `${r.closed} closed` : '', r.paid ? count(r.paid, 'pay change') : ''].filter(Boolean).join(', ');

export function newsText(fresh: number, matching: number) {
  return { title: `Job Scout: ${count(fresh, 'new job')}`, body: matching ? `${matching} ${matching === 1 ? 'matches' : 'match'} your preferences.` : 'None match all your preferences, but they fit your skills.' };
}
