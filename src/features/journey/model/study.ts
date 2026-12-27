// Regular work as part of what you have earned: one step for each month with active days.

import type { Days } from '../../activity/model/merge.ts';
import { SITE } from '../../activity/model/sites.ts';
import type { Site } from '../../activity/model/types.ts';
import { POINTS, STUDY_CAP, type Step } from './steps.ts';

export function studySteps(days: Days): Step[] {
  const months = new Map<string, string[]>();
  for (const d of Object.keys(days).sort()) months.set(d.slice(0, 7), [...(months.get(d.slice(0, 7)) ?? []), d]);
  return [...months].map(([month, active]) => {
    const n = active.length;
    const points = Math.min(STUDY_CAP, n * POINTS.study);
    const places = [...new Set(active.flatMap((d) => Object.keys(days[d].counts) as (Site | 'app')[]))].map((p) => (p === 'app' ? 'this app' : SITE[p].label));
    return { id: `study-${month}`, on: active[n - 1], exact: true, kind: 'study', title: `Active on ${n} day${n === 1 ? '' : 's'}`, detail: places.join(', '), points, why: `Active days ${points}${n > STUDY_CAP ? ' (the most for one month)' : ''}` };
  });
}
