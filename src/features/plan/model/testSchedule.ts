// When a test is due and how big it is. Mondays carry the weekly test, Wednesdays and Fridays a
// contest, and the end of a month or of the plan the unit test.

import { addDays } from '../../dsa/progress/dates.ts';
import { endDay } from './build.ts';
import type { DsaTest, TestKind, TestSize, TestSlot } from './testTypes.ts';
import type { PlanSettings } from './types.ts';

export const TEST_NAME: Record<TestKind, string> = { contest: 'Contest', weekly: 'Weekly test', unit: 'Unit test' };

/** Days after its own day that a missed test can still be taken. */
const GRACE = 1;
/** A unit test needs this many days of revision behind it. */
const UNIT_AFTER = 14;

const size = (covered: number, minutes: number, questions = 0): TestSize => ({ covered, minutes, questions, block: minutes + (covered + 1) * 10 });
/** Largest first. A day with little DSA time gets a smaller test instead of an overfull day. */
const SIZES = [size(3, 120, 10), size(3, 90), size(2, 60), size(1, 35), size(0, 25)];
const LARGEST: Record<TestKind, number> = { unit: 0, weekly: 1, contest: 2 };

export const sizeFor = (kind: TestKind, dsaMinutes: number): TestSize => SIZES.slice(LARGEST[kind]).find((s) => s.block <= dsaMinutes) ?? SIZES[SIZES.length - 1];

/** What tests and their reviews take out of an average day: two contests and a weekly test in seven days. */
export const testMinutesADay = (dsaMinutes: number) => (dsaMinutes ? (2 * sizeFor('contest', dsaMinutes).block + sizeFor('weekly', dsaMinutes).block) / 7 : 0);

/** The test that belongs to a day, if any. Never on the first day: nothing is revised yet. */
export function kindOn(day: string, s: PlanSettings): TestKind | undefined {
  if (day <= s.start) return undefined;
  const monthEnds = addDays(day, 1).endsWith('-01') && day >= addDays(s.start, UNIT_AFTER);
  if (day === endDay(s) || monthEnds) return 'unit';
  const weekday = new Date(`${day}T00:00:00`).getDay();
  return weekday === 1 ? 'weekly' : weekday === 3 || weekday === 5 ? 'contest' : undefined;
}

/** The test for today: today's own, or one missed yesterday. One finished today stays, so its time stays counted. */
export function testFor(today: string, s: PlanSettings, tests: Record<string, DsaTest>, dsaMinutes: number): TestSlot | undefined {
  for (let back = 0; back <= GRACE; back++) {
    const id = addDays(today, -back);
    const kind = kindOn(id, s);
    if (!kind) continue;
    const taken = tests[id];
    if (taken?.skipped || (taken?.finishedOn && taken.finishedOn !== today)) return undefined;
    const planned = sizeFor(kind, dsaMinutes);
    return { ...planned, id, kind, ...(taken ? { minutes: taken.minutes, block: taken.minutes + taken.problems.length * 10 } : {}) };
  }
  return undefined;
}

export function nextTest(after: string, s: PlanSettings): { on: string; kind: TestKind } {
  for (let day = addDays(after, 1); ; day = addDays(day, 1)) {
    const kind = kindOn(day, s);
    if (kind) return { on: day, kind };
  }
}
