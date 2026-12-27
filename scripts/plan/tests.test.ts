import assert from 'node:assert/strict';
import { buildDay } from '../../src/features/plan/model/build.ts';
import { trackMinutes } from '../../src/features/plan/model/shares.ts';
import { emptyPlan, parsePlan } from '../../src/features/plan/model/state.ts';
import { pickTest } from '../../src/features/plan/model/testPick.ts';
import { cleared, finishTest, missedGroups, skipTest, solve, solveLate, startTest, stuckCounts, timeText } from '../../src/features/plan/model/testResult.ts';
import { kindOn, nextTest, sizeFor, testFor } from '../../src/features/plan/model/testSchedule.ts';
import type { DsaTest, TestSlot } from '../../src/features/plan/model/testTypes.ts';
import { test } from '../tracker/harness.ts';
import { everything, rated, settings } from './fixtures.ts';

// 1 January 2027 is a Friday; the plan ends on the 20th.
const groups = everything().map((g) => ({ ...g, items: g.items.map((i) => ({ ...i, answer: 'x' })) }));
const today = '2027-01-06';
const slot: TestSlot = { ...sizeFor('contest', 180), id: today, kind: 'contest' };
const pick = (over = {}) => pickTest({ slot, groups, progress: {}, levels: {}, tests: {}, today, now: 1000, ...over });

test('Monday is the weekly test, Wednesday and Friday contests, and the plan ends with a unit test', () => {
  const kinds = ['2027-01-01', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-08', '2027-01-20', '2027-01-31'].map((d) => kindOn(d, settings));
  assert.deepEqual(kinds, [undefined, 'weekly', undefined, 'contest', 'contest', 'unit', 'unit']);
  assert.deepEqual(nextTest('2027-01-06', settings), { on: '2027-01-08', kind: 'contest' });
});

test('a test shrinks to the DSA time of the day', () => {
  assert.deepEqual([sizeFor('weekly', 180), sizeFor('contest', 65), sizeFor('unit', 20)].map((s) => [s.covered + 1, s.minutes]), [[4, 90], [2, 35], [1, 25]]);
});

test('a missed test can be taken the next day, then it is gone', () => {
  assert.equal(testFor('2027-01-07', settings, {}, 180)?.id, today);
  const done = { ...pick(), finishedAt: 2000, finishedOn: today };
  assert.equal(testFor(today, settings, { [today]: done }, 180)?.id, today, 'stays on the day it was taken');
  assert.equal(testFor('2027-01-07', settings, { [today]: done }, 180), undefined);
  assert.equal(testFor(today, settings, { [today]: { ...done, skipped: true } }, 180), undefined);
  assert.equal(testFor('2027-01-10', settings, {}, 180), undefined);
});

test('two problems come from revised topics and one from a topic not started', () => {
  const progress = { 'arrays-1': rated('shaky', '2027-01-05', today), 'trees-1': rated('good', '2027-01-05', today), 'arrays-2': rated('good', '2027-01-05', today) };
  const t = pick({ progress });
  assert.deepEqual(t.problems.filter((p) => p.role === 'covered').map((p) => p.id).sort(), ['arrays-1', 'trees-1']);
  assert.ok(['graphs', 'dp'].includes(t.problems.find((p) => p.role === 'next')!.group));
  assert.deepEqual(pick({ progress }), t, 'the same test every time it is built');
  const again = pick({ progress, slot: { ...slot, id: 'extra-1' }, tests: { [today]: t } });
  assert.ok(!again.problems.some((p) => t.problems.some((x) => x.id === p.id)), 'no repeats while others are left');
});

test('with nothing revised yet a test is still full, and a unit test adds questions', () => {
  assert.equal(new Set(pick().problems.map((p) => p.group)).size, 3);
  assert.equal(pick({ slot: { ...slot, ...sizeFor('unit', 180), kind: 'unit' } }).questions.length, 10);
});

test('solving past the time counts, the first solve sets the time, and nothing counts after the finish', () => {
  const t = pick();
  const [a, b, c] = t.problems.map((p) => p.id);
  const at = (min: number) => 1000 + min * 60_000;
  let s = startTest(t)(emptyPlan());
  s = solve(t.id, a, 'app', at(20))(s);
  s = solve(t.id, a, 'app', at(50))(s);
  s = solve(t.id, b, 'outside', at(70))(s);
  const all = finishTest(t.id, at(99), today)(solve(t.id, c, 'app', at(84))(s)).tests[t.id];
  assert.deepEqual([all.problems[0].seconds, cleared(all), timeText(all)], [1200, true, '84 min, 24 over']);
  const cut = finishTest(t.id, at(55), today)(s);
  assert.equal(solve(t.id, c, 'app', at(56))(cut).tests[t.id].problems[2].result, undefined);
  assert.equal(startTest({ ...t, minutes: 1 })(cut).tests[t.id].minutes, 60, 'starting again keeps the first one');
});

test('a missed topic leads the plan for a week, and the test takes its time out of DSA', () => {
  const problems: DsaTest['problems'] = [{ id: 'dp-1', group: 'dp', role: 'covered', stuck: 'slow' }, { id: 'arrays-1', group: 'arrays', role: 'covered', result: 'solved' }];
  const tests = { [today]: { ...pick(), problems, finishedAt: 2000, finishedOn: today } };
  assert.deepEqual([missedGroups(tests, '2027-01-08'), missedGroups(tests, '2027-01-13')], [['dp'], []]);
  assert.deepEqual(stuckCounts(tests), [['slow', 1]]);
  const day = buildDay({ groups, progress: {}, settings, levels: {}, today, missed: ['dp'], test: { id: today, block: 90 } }, 'a');
  assert.match(day.items[0].id, /^dp/);
  const spent = day.items.filter((i) => i.track === 'dsa').reduce((n, i) => n + i.minutes, 0);
  assert.ok(spent <= trackMinutes(settings.study, groups).dsa - 90);
});

test('a plan saved before tests existed still loads', () => {
  const { tests: _, ...old } = emptyPlan();
  assert.deepEqual(parsePlan(old)?.tests, {});
});

test('a skipped test can still be taken, and a late solve counts only on the same day', () => {
  const t = pick();
  const id = t.problems[0].id;
  const s = finishTest(t.id, 5000, today)(startTest(t)(skipTest(t.id, 'contest', 500)(emptyPlan())));
  assert.equal(s.tests[t.id].problems.length, 3);
  assert.equal(solveLate(t.id, id, 'app', '2027-01-07')(s).tests[t.id].problems[0].result, undefined);
  assert.equal(solveLate(t.id, id, 'app', today)(s).tests[t.id].problems[0].result, 'late');
});
