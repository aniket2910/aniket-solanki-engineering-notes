// The line, one value a day, like the price of an investment. It has two parts:
//   earned: points from education, roles, wins and active days. These stay.
//   form:   0 to 100, how active the last weeks were. A busy day lifts it, a quiet day lets it slip.

import type { Days } from '../../activity/model/merge.ts';
import { dayOf, isoOf, type Point, type Span } from './line.ts';

export interface Value {
  day: number;
  value: number;
  earned: number;
  form: number;
  /** Against the day before. */
  change: number;
}

/** A quiet day keeps this share of your form, so it halves in about ten quiet days. */
export const KEEP = 0.93;
/** A day with this many units counts as a full one. Smaller days count for more than their share: showing up matters. */
export const FULL_DAY = 8;

export const effort = (units: number) => Math.min(1, Math.sqrt(units / FULL_DAY));

export function series(points: Point[], days: Days, today: string): Value[] {
  const first = [points[0]?.on, Object.keys(days).sort()[0]].filter((x): x is string => !!x).sort()[0];
  if (!first) return [];
  const out: Value[] = [];
  let [form, earned, at] = [0, 0, 0];
  for (let day = dayOf(first); day <= dayOf(today); day++) {
    for (; at < points.length && points[at].day <= day; at++) earned = points[at].total;
    const did = days[isoOf(day)];
    // Today is not over: until you do something, it holds yesterday's form rather than showing a drop.
    if (did || day < dayOf(today)) form = form * KEEP + 100 * (1 - KEEP) * effort(did?.units ?? 0);
    const value = Math.round(earned + form);
    out.push({ day, value, earned, form: Math.round(form), change: value - (out.at(-1)?.value ?? 0) });
  }
  return out;
}

/** The days on screen. Days follow each other without gaps, so this is a slice. */
export function shownIn(values: Value[], s: Span): Value[] {
  const first = values[0]?.day ?? 0;
  return values.slice(Math.max(0, Math.ceil(s.from) - first), Math.max(0, Math.floor(s.to) - first + 1));
}

/** At most one value for each pixel: the last of each group, plus its highest and lowest so no peak is lost. */
export function thin(values: Value[], most: number): Value[] {
  const size = Math.ceil(values.length / Math.max(1, most / 3));
  if (size <= 3) return values;
  const out: Value[] = [];
  for (let i = 0; i < values.length; i += size) {
    const group = values.slice(i, i + size);
    const by = [...group].sort((a, b) => a.value - b.value);
    out.push(...[...new Set([by[0], by.at(-1)!, group.at(-1)!])].sort((a, b) => a.day - b.day));
  }
  return out;
}
