// The growth line: every step in order with the total after it, and what a zoomed window shows.

import { educationSteps } from './education.ts';
import { entrySteps, roleSteps, type JourneyInput, type Step } from './steps.ts';
import { studySteps } from './study.ts';

export type Point = Step & { day: number; total: number };
/** Days since 1970, so dates can be placed and compared as numbers. */
export type Span = { from: number; to: number };

export const dayOf = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
export const isoOf = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);

export function journey(input: JourneyInput): Point[] {
  const steps = [...educationSteps(input.education, input.today), ...roleSteps(input), ...entrySteps(input), ...studySteps(input.days)];
  let total = 0;
  return steps.sort((a, b) => a.on.localeCompare(b.on) || a.points - b.points).map((s) => ({ ...s, day: dayOf(s.on), total: (total += s.points) }));
}

const SHORTEST = 14;

/** The whole line, from its first day to today. */
export const fullSpan = (first: number, today: number): Span => ({ from: Math.min(first, today - SHORTEST), to: today });

/** Keeps a window inside the line, and never closer than two weeks. */
export function clamp(s: Span, full: Span): Span {
  const length = Math.min(full.to - full.from, Math.max(SHORTEST, s.to - s.from));
  const to = Math.min(full.to, Math.max(full.from + length, s.to));
  return { from: to - length, to };
}

/** Zooms around a day that stays where it is. Below 1 zooms in. */
export function zoom(s: Span, factor: number, at: number, full: Span): Span {
  const length = Math.min(full.to - full.from, Math.max(SHORTEST, (s.to - s.from) * factor));
  const share = (at - s.from) / (s.to - s.from);
  return clamp({ from: at - length * share, to: at + length * (1 - share) }, full);
}

export const pan = (s: Span, days: number, full: Span): Span => clamp({ from: s.from + days, to: s.to + days }, full);

/** Year marks when zoomed out, then quarters, months and weeks: never more than fits. */
export function timeTicks(s: Span, most: number): { day: number; label: string }[] {
  const start = new Date(s.from * 86_400_000);
  if (s.to - s.from < 100) {
    const every = [1, 2, 7, 14, 28].find((n) => (s.to - s.from) / n <= most) ?? 28;
    return Array.from({ length: Math.floor((s.to - s.from) / every) + 1 }, (_, i) => Math.floor(s.to) - i * every)
      .filter((day) => day >= s.from)
      .reverse()
      .map((day) => ({ day, label: new Date(day * 86_400_000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) }));
  }
  for (const step of [1, 3, 6, 12, 24, 48]) {
    const out: { day: number; label: string }[] = [];
    for (let m = Math.ceil((start.getUTCFullYear() * 12 + start.getUTCMonth()) / step) * step; ; m += step) {
      const day = Date.UTC(Math.floor(m / 12), m % 12, 1) / 86_400_000;
      if (day > s.to) break;
      if (day < s.from) continue;
      const name = new Date(day * 86_400_000).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
      out.push({ day, label: m % 12 === 0 ? String(m / 12) : name });
    }
    if (out.length <= most) return out;
  }
  return [];
}

/** Three to six round numbers for the scale. */
export function valueTicks(low: number, high: number): number[] {
  const step = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2500, 5000].find((n) => (high - low) / n <= 5) ?? 10_000;
  const out: number[] = [];
  for (let v = Math.ceil(low / step) * step; v <= high; v += step) out.push(v);
  return out;
}
