// How a day's study time is split between DSA, concepts, system design and speaking.

import type { RoundKind } from '../../tracker/model/roundTypes.ts';
import { fits } from './clock.ts';
import type { PlanGroup, PlanSettings, Track } from './types.ts';

export const TRACKS: Track[] = ['dsa', 'theory', 'design', 'speaking'];
export const TRACK_LABEL: Record<Track, string> = { dsa: 'DSA', theory: 'Concepts', design: 'System design', speaking: 'Speaking' };

type Shares = Record<Track, number>;
const split = (dsa: number, theory: number, design: number, speaking: number): Shares => ({ dsa, theory, design, speaking });

const NORMAL = split(30, 29, 27, 14);

/** Before an interview the round decides the split. Nothing drops to zero: skipped topics are the ones that get asked. */
const BY_ROUND: Record<RoundKind, Shares> = {
  dsa: split(60, 20, 5, 15),
  'system-design': split(12, 13, 60, 15),
  frontend: split(20, 60, 5, 15),
  'take-home': split(20, 50, 20, 10),
  behavioural: split(5, 10, 10, 75),
  'hiring-manager': split(5, 15, 25, 55),
  screen: split(10, 20, 10, 60),
  other: split(30, 30, 25, 15),
};

/** Minutes per track for one day, over the tracks that have something chosen. */
export function trackMinutes(study: number, groups: PlanGroup[], round?: RoundKind): Shares {
  const shares = round ? BY_ROUND[round] : NORMAL;
  const has = TRACKS.filter((t) => groups.some((g) => g.track === t));
  const total = has.reduce((sum, t) => sum + shares[t], 0) || 1;
  return Object.fromEntries(TRACKS.map((t) => [t, has.includes(t) ? Math.round((study * shares[t]) / total / 5) * 5 : 0])) as Shares;
}

/** The order of the day: before an interview, the track that matters most gets your freshest hours. */
export const trackOrder = (minutes: Shares, round?: RoundKind): Track[] => (round ? [...TRACKS].sort((a, b) => minutes[b] - minutes[a]) : TRACKS);

/** The most study that fits in the day once meals, breaks and everything else are in. */
export function mostStudy(s: PlanSettings, groups: PlanGroup[]): number {
  let study = 16 * 60;
  while (study > 30 && !fits(s, trackMinutes(study, groups))) study -= 30;
  return study;
}
