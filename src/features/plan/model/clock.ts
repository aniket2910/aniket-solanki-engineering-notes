// Turns your hours into a timetable. Study is cut into sessions of at most 90 minutes with breaks,
// and meals are placed when their time comes.

import type { PlanSettings, Track } from './types.ts';

export interface Slot {
  from: number;
  to: number;
  kind: Track | 'morning' | 'lunch' | 'dinner' | 'break' | 'jobs' | 'free' | 'spare';
}

const LONGEST = 90;
const BREAK = 15;
const LUNCH_AT = 12 * 60 + 30;
const DINNER_AT = 19 * 60 + 45;
const DAY = 24 * 60;

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};

/** 810 → "1:30 pm". */
export function clockTime(min: number): string {
  const h = Math.floor(min / 60) % 24;
  return `${h % 12 || 12}:${String(min % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

/** 95 → "1 h 35 min". */
export function hours(min: number): string {
  const [h, m] = [Math.floor(min / 60), Math.round(min % 60)];
  return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(' ');
}

/** When you go to bed, in minutes from midnight of the day you woke up. */
export const bedtime = (s: PlanSettings) => (toMinutes(s.sleep) <= toMinutes(s.wake) ? toMinutes(s.sleep) + DAY : toMinutes(s.sleep));

function sessions(minutes: number): number[] {
  if (minutes < 5) return [];
  const n = Math.ceil(minutes / LONGEST);
  const steps = Math.round(minutes / 5); // in fives, so sessions start at tidy times
  return Array.from({ length: n }, (_, i) => 5 * (Math.floor(steps / n) + (i < steps % n ? 1 : 0)));
}

const USUAL: Track[] = ['dsa', 'theory', 'design', 'speaking'];

/** Job applications sit before the last kind of session. */
export function timetable(s: PlanSettings, minutes: Record<Track, number>, order: Track[] = USUAL): Slot[] {
  const out: Slot[] = [];
  let at = toMinutes(s.wake);
  const add = (kind: Slot['kind'], length: number) => {
    if (length <= 0) return;
    out.push({ kind, from: at, to: at + length });
    at += length;
  };
  const meals: ['lunch' | 'dinner', number, number][] = [['lunch', LUNCH_AT, s.lunch], ['dinner', DINNER_AT, s.dinner]];
  add('morning', s.morning);
  const work: [Slot['kind'], number][] = [...order.slice(0, -1), 'jobs' as const, ...order.slice(-1)].flatMap((k) =>
    (k === 'jobs' ? [s.jobs].filter(Boolean) : sessions(minutes[k])).map((n): [Slot['kind'], number] => [k, n]),
  );
  for (const [kind, length] of work) {
    const last = out.at(-1)?.kind;
    if (meals.length && at + length / 2 >= meals[0][1]) add(meals[0][0], meals.shift()![2]);
    else if (last && last !== 'morning') add('break', BREAK);
    add(kind, length);
  }
  // Work ended before these meals: wait for their time, as far as bedtime allows.
  let after = meals.reduce((sum, m) => sum + m[2], s.free);
  for (const [kind, time, length] of meals) {
    add('spare', Math.min(time - at, bedtime(s) - at - after));
    add(kind, length);
    after -= length;
  }
  add('free', s.free);
  add('spare', bedtime(s) - at);
  return out;
}

/** True when everything ends before bedtime. */
export function fits(s: PlanSettings, minutes: Record<Track, number>): boolean {
  return (timetable(s, minutes).at(-1)?.to ?? 0) <= bedtime(s);
}
