// The level of a topic: what you said in the level check, until your own ratings say otherwise.

import { LEVELS, rank } from '../../dsa/progress/levels.ts';
import type { Rating } from '../../dsa/progress/types.ts';
import type { PlanGroup, Progress } from './types.ts';

/** Ratings needed before your results replace what you said in the level check. */
const ENOUGH = 3;

export interface GroupLevel {
  level?: Rating;
  /** How many items in the group you have rated. */
  rated: number;
  /** True once the level comes from ratings, not from the level check. */
  proven: boolean;
}

export function groupLevel(group: PlanGroup, progress: Progress, said?: Rating): GroupLevel {
  const ranks = group.items.flatMap((i) => (progress[i.id]?.last ? [rank(progress[i.id].last!)] : []));
  if (ranks.length < ENOUGH) return { level: said, rated: ranks.length, proven: false };
  const mean = ranks.reduce((a, b) => a + b, 0) / ranks.length;
  return { level: LEVELS[Math.round(mean)].r, rated: ranks.length, proven: true };
}
