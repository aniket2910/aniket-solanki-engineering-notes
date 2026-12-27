import assert from 'node:assert/strict';
import { buildDay } from '../../src/features/plan/model/build.ts';
import { bedtime, clockTime, fits, hours, timetable } from '../../src/features/plan/model/clock.ts';
import { groupLevel } from '../../src/features/plan/model/levels.ts';
import { mixed } from '../../src/features/plan/model/order.ts';
import { pace } from '../../src/features/plan/model/pace.ts';
import { mostStudy, trackMinutes, trackOrder } from '../../src/features/plan/model/shares.ts';
import { emptyPlan, parsePlan, saveDay } from '../../src/features/plan/model/state.ts';
import { test } from '../tracker/harness.ts';
import { everything, group, item, rated, settings } from './fixtures.ts';

const today = '2027-01-01';
const base = { groups: everything(), progress: {}, settings, levels: {}, today };
const sum = (xs: { minutes: number }[]) => xs.reduce((a, x) => a + x.minutes, 0);

test('a timetable has no gaps or overlaps, keeps sessions to 90 minutes and ends at bedtime', () => {
  const slots = timetable(settings, trackMinutes(settings.study, base.groups));
  slots.slice(1).forEach((s, i) => assert.equal(s.from, slots[i].to));
  assert.ok(slots.every((s) => !['dsa', 'theory', 'design', 'speaking'].includes(s.kind) || s.to - s.from <= 90));
  assert.equal(slots.at(-1)!.to, bedtime(settings));
  assert.deepEqual(['lunch', 'dinner', 'jobs'].map((k) => slots.filter((s) => s.kind === k).length), [1, 1, 1]);
});

test('a light day keeps meals at meal times and never has two breaks in a row', () => {
  const light = { ...settings, study: 120, jobs: 0 };
  const slots = timetable(light, trackMinutes(120, base.groups));
  assert.ok(slots.find((s) => s.kind === 'lunch')!.from >= 12 * 60 && slots.find((s) => s.kind === 'dinner')!.from >= 19 * 60);
  assert.ok(slots.slice(1).every((s, i) => s.kind !== 'break' || slots[i].kind !== 'break'));
  assert.equal(slots.at(-1)!.to, bedtime(light));
});

test('hours that do not fit are refused, and the limit itself fits, past midnight too', () => {
  assert.equal(fits({ ...settings, study: 900 }, trackMinutes(900, base.groups)), false);
  for (const s of [settings, { ...settings, wake: '10:00', sleep: '02:00' }]) {
    const most = mostStudy(s, base.groups);
    assert.ok(most >= 540 && fits(s, trackMinutes(most, base.groups)));
  }
  assert.deepEqual([clockTime(810), clockTime(0), hours(95), hours(60), hours(0)], ['1:30 pm', '12:00 am', '1 h 35 min', '1 h', '0 min']);
});

test('a day stays within its time, has no repeats, and mixes three topics', () => {
  const day = buildDay(base, 'a');
  assert.ok(sum(day.items) <= settings.study);
  assert.equal(new Set(day.items.map((i) => i.id)).size, day.items.length);
  const dsa = day.items.filter((i) => i.track === 'dsa').map((i) => i.id.split('-')[0]);
  assert.deepEqual(dsa.slice(0, 4), ['arrays', 'trees', 'graphs', 'arrays']);
  assert.equal(dsa.length, 16, 'twice the even pace of 160 problems in 20 days');
});

test('spare time turns new problems into full solves, within the budget', () => {
  const dsa = buildDay(base, 'a').items.filter((i) => i.track === 'dsa');
  assert.ok(dsa.some((i) => i.minutes === 25) && dsa.some((i) => i.minutes === 4));
  assert.ok(sum(dsa) <= trackMinutes(settings.study, base.groups).dsa);
});

test('the weakest topic comes first, and due items come before new ones with full time', () => {
  assert.match(buildDay({ ...base, levels: { dp: 'again' } }, 'a').items[0].id, /^dp/);
  const progress = { 'graphs-5': rated('shaky', '2026-12-30', '2026-12-31'), 'graphs-6': rated('good', '2026-12-30', '2027-01-09') };
  const day = buildDay({ ...base, progress }, 'a');
  assert.deepEqual(day.items[0], { id: 'graphs-5', track: 'dsa', reason: 'due', minutes: 25 });
  assert.ok(!day.items.some((i) => i.id === 'graphs-6'));
});

test('planning again keeps what is done and gives the rest the time left', () => {
  const first = buildDay(base, 'a');
  const done = first.items.slice(0, 5);
  const progress = Object.fromEntries(done.map((d) => [d.id, rated('good', today, '2027-01-04')]));
  const again = buildDay({ ...base, progress, done }, 'b');
  assert.deepEqual(again.items.slice(0, 5), done);
  assert.ok(sum(again.items) <= settings.study);
  assert.equal(new Set(again.items.map((i) => i.id)).size, again.items.length);
});

test('before an interview its round leads, and every DSA topic still appears', () => {
  const ask = item('asked:1', 'asked/1', 'design', { kind: 'asked', minutes: 30, fullMinutes: 30 });
  const day = buildDay({ ...base, round: 'system-design', boosts: [{ item: ask, reason: 'reported' }] }, 'a', 'Orbit');
  const design = day.items.filter((i) => i.track === 'design');
  assert.deepEqual([design[0].id, design[0].reason, day.extras[0].id, day.focus], ['asked:1', 'reported', 'asked:1', 'Orbit']);
  const topics = new Set(day.items.filter((i) => i.track === 'dsa').map((i) => i.id.split('-')[0]));
  assert.equal(topics.size, 4);
});

test('a company question you know well rests until it is due, a weak one returns at once', () => {
  const ask = (id: string) => ({ item: item(id, 'asked/1', 'design', { kind: 'asked' }), reason: 'reported' as const });
  const progress = { known: rated('good', '2026-12-31', '2027-01-03'), shaky: rated('shaky', '2026-12-31', '2027-01-03') };
  const ids = buildDay({ ...base, progress, round: 'system-design', boosts: [ask('known'), ask('shaky')] }, 'a').items.map((i) => i.id);
  assert.deepEqual([ids.includes('known'), ids.includes('shaky')], [false, true]);
  assert.equal(trackOrder(trackMinutes(540, base.groups, 'system-design'), 'system-design')[0], 'design');
});

test('a reported question gets time for one full attempt, a likely one only the spoken answer', () => {
  const boosts = [{ item: item('r', 'x', 'design'), reason: 'reported' as const }, { item: item('l', 'x', 'design'), reason: 'likely' as const }];
  const items = buildDay({ ...base, round: 'system-design', boosts }, 'a').items;
  assert.deepEqual(['r', 'l'].map((id) => items.find((i) => i.id === id)?.minutes), [25, 4]);
});

test('a level comes from the check until three ratings prove otherwise', () => {
  const g = group('dp', 'dsa', 5);
  assert.deepEqual(groupLevel(g, {}, 'good'), { level: 'good', rated: 0, proven: false });
  const progress = Object.fromEntries([0, 1, 2].map((i) => [`dp-${i}`, rated('again', today, today)]));
  assert.deepEqual(groupLevel(g, progress, 'good'), { level: 'again', rated: 3, proven: true });
  assert.deepEqual(mixed([[g.items[0]], [], [g.items[1], g.items[2]]], 1).length, 3);
});

test('pace says when too little time is set, and which track is behind', () => {
  assert.equal(pace(base.groups, {}, settings, today).onTime, true);
  const slow = pace(base.groups, {}, { ...settings, study: 60 }, today);
  assert.ok(!slow.onTime && slow.finish > slow.end && slow.slowest);
});

test('a saved plan is read back, old days are dropped, and other data is refused', () => {
  let s = emptyPlan();
  for (let i = 0; i < 70; i++) s = saveDay({ on: `2027-${String(1 + Math.floor(i / 28)).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`, basis: 'a', items: [], extras: [] })(s);
  assert.equal(Object.keys(s.days).length, 60);
  assert.deepEqual(parsePlan(JSON.parse(JSON.stringify(s))), s);
  assert.equal(parsePlan({ version: 2 }), null);
});
