import { keepTestDrafts } from '../../../dsa/progress/actions';
import { pickTest } from '../../model/testPick';
import { startTest } from '../../model/testResult';
import type { TestSlot } from '../../model/testTypes';
import { changePlan } from '../../store';
import type { Planner } from '../../usePlanner';

/** Code from this many earlier tests stays in the editor for a later look. */
export const KEEP_CODE = 8;

/** Picks the problems and starts the clock. */
export function begin(p: Planner, slot: TestSlot) {
  const recent = Object.values(p.tests).sort((a, b) => b.startedAt - a.startedAt).slice(0, KEEP_CODE).map((t) => t.id);
  keepTestDrafts([slot.id, ...recent]);
  changePlan(startTest(pickTest({ slot, groups: p.groups, progress: p.progress, levels: p.levels, tests: p.tests, today: p.today, now: Date.now() })));
  window.scrollTo(0, 0);
}
