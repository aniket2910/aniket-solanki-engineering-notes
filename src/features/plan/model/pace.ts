// Whether the plan ends on time at the hours you set, and what is still to cover.

import { addDays } from '../../dsa/progress/dates.ts';
import { daysLeft, endDay, REPEATS } from './build.ts';
import { TRACKS, trackMinutes } from './shares.ts';
import { testMinutesADay } from './testSchedule.ts';
import type { PlanGroup, PlanSettings, Progress, Track } from './types.ts';

/** Repeats may take the other half of a session (see build.ts), so this much always covers new items. */
const NEW_SHARE = 1 - REPEATS;

export interface Pace {
  covered: number;
  total: number;
  /** The day everything has been covered once. */
  finish: string;
  end: string;
  onTime: boolean;
  /** The track that needs the longest. */
  slowest?: Track;
}

export function pace(groups: PlanGroup[], progress: Progress, settings: PlanSettings, today: string): Pace {
  const minutes = trackMinutes(settings.study, groups);
  minutes.dsa -= testMinutesADay(minutes.dsa);
  const from = today > settings.start ? today : settings.start;
  const items = groups.flatMap((g) => g.items);
  const covered = items.filter((i) => progress[i.id]?.reviews).length;
  let [need, slowest]: [number, Track | undefined] = [0, undefined];
  for (const t of TRACKS) {
    const left = items.filter((i) => i.track === t && !progress[i.id]?.reviews).reduce((sum, i) => sum + i.minutes, 0);
    const days = left ? Math.ceil(left / Math.max(1, minutes[t] * NEW_SHARE)) : 0;
    if (days > need) [need, slowest] = [days, t];
  }
  const end = endDay(settings);
  const onTime = need <= daysLeft(settings, from) && from <= end;
  return { covered, total: items.length, end, onTime, finish: onTime ? end : addDays(from, Math.max(0, need - 1)), slowest: onTime ? undefined : slowest };
}
