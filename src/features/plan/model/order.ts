// The order topics are taken in: weakest first, then mixed.

import { rank } from '../../dsa/progress/levels.ts';
import { groupLevel } from './levels.ts';
import type { PlanGroup, PlanItem, PlanState, Progress } from './types.ts';

/** Topics missed in a recent test first, then the weakest. A topic you have said nothing about sits between Rusty and Got this. */
export function byNeed(groups: PlanGroup[], progress: Progress, levels: PlanState['levels'], missed: string[] = []) {
  const need = new Map(groups.map((g) => [g.id, missed.includes(g.id) ? -1 : ((l) => (l ? rank(l) : 1.5))(groupLevel(g, progress, levels[g.id]).level)]));
  return [...groups].sort((a, b) => need.get(a.id)! - need.get(b.id)! || a.order - b.order);
}

/** Takes one from each open topic in turn, opening the next topic when one runs out. */
export function mixed(lists: PlanItem[][], open: number): PlanItem[] {
  const queue = lists.filter((l) => l.length).map((l) => [...l]);
  const live = queue.splice(0, open);
  const out: PlanItem[] = [];
  while (live.length) {
    for (let i = 0; i < live.length; i++) {
      out.push(live[i].shift()!);
      if (live[i].length) continue;
      const next = queue.shift();
      if (next) live[i] = next;
      else live.splice(i--, 1);
    }
  }
  return out;
}
