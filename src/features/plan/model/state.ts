// The saved plan document and every change to it.

import type { Rating } from '../../dsa/progress/types.ts';
import type { DayPlan, Interview, PlannedItem, PlanSettings, PlanState, Progress } from './types.ts';

/** Days of plans kept. Older days live on in the activity heatmap. */
const KEEP = 60;

export const emptyPlan = (): PlanState => ({ version: 1, settings: null, levels: {}, interviews: [], days: {}, tests: {} });

export const defaultSettings = (start: string, subjects: string[]): PlanSettings => ({
  start, days: 21, wake: '07:00', sleep: '23:00', morning: 60, lunch: 30, dinner: 30, free: 60, jobs: 0, study: 180, subjects,
});

export function parsePlan(raw: unknown): PlanState | null {
  const p = raw as PlanState | null;
  if (!p || typeof p !== 'object' || p.version !== 1 || typeof p.days !== 'object') return null;
  return { ...emptyPlan(), ...p };
}

type Change = (s: PlanState) => PlanState;

export const saveSettings = (settings: PlanSettings): Change => (s) => ({ ...s, settings });
export const startOn = (day: string): Change => (s) => (s.settings ? { ...s, settings: { ...s.settings, start: day } } : s);
export const setLevel = (group: string, level: Rating): Change => (s) => ({ ...s, levels: { ...s.levels, [group]: level } });
export const addInterview = (i: Interview): Change => (s) => ({ ...s, interviews: [...s.interviews, i] });
export const removeInterview = (id: string): Change => (s) => ({ ...s, interviews: s.interviews.filter((i) => i.id !== id) });

export const saveDay = (day: DayPlan): Change => (s) => {
  if (s.days[day.on]?.basis === day.basis) return s;
  const kept = Object.entries({ ...s.days, [day.on]: day }).sort(([a], [b]) => b.localeCompare(a)).slice(0, KEEP);
  return { ...s, days: Object.fromEntries(kept) };
};

/** An item counts as done once you rated it that day, here or on its own page. */
export const isDone = (id: string, on: string, progress: Progress) => progress[id]?.lastDay === on;
export const doneItems = (day: DayPlan | undefined, progress: Progress): PlannedItem[] => day?.items.filter((i) => isDone(i.id, day.on, progress)) ?? [];

/** A short fingerprint: when it changes, today is planned again around what is already done. */
export function basisOf(...parts: unknown[]): string {
  let h = 5381;
  for (const c of JSON.stringify(parts)) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return h.toString(36);
}
