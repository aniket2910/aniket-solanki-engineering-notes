// How long ago a job was posted. An early application is far more likely to be read, so this decides the order.

import { isoToday } from '../../tracker/model/empty.ts';
import type { Lead } from './types.ts';

export type Age = 'fresh' | 'recent' | 'older' | 'old' | 'unknown';

export const FRESH_DAYS = 7;
export const AGE_HEADING: Record<Age, string> = {
  fresh: 'Fresh: posted in the last 7 days',
  recent: 'Posted in the last 30 days',
  older: 'Posted 1 to 2 months ago',
  old: 'Posted more than 2 months ago',
  unknown: 'Posting date not known',
};

/** Whole days since it was posted; a date in the future counts as today. */
export function daysOld(l: Pick<Lead, 'postedOn'>, today = isoToday()): number | undefined {
  return l.postedOn ? Math.max(0, Math.round((Date.parse(today) - Date.parse(l.postedOn)) / 86_400_000)) : undefined;
}

export function ageOf(l: Pick<Lead, 'postedOn'>, today?: string): Age {
  const days = daysOld(l, today);
  if (days === undefined) return 'unknown';
  return days <= FRESH_DAYS ? 'fresh' : days <= 30 ? 'recent' : days <= 60 ? 'older' : 'old';
}

/** "today", "3 days ago", "2 weeks ago", "4 months ago". */
export function agoText(days: number): string {
  if (days < 2) return days ? 'yesterday' : 'today';
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  return days < 730 ? `${Math.floor(days / 30.4)} months ago` : `${Math.floor(days / 365)} years ago`;
}
