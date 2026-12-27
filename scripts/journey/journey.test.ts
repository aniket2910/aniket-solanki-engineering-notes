import assert from 'node:assert/strict';
import { clamp, dayOf, fullSpan, journey, pan, timeTicks, valueTicks, zoom } from '../../src/features/journey/model/line.ts';
import { medals, MEDAL_LEVELS } from '../../src/features/journey/model/medals.ts';
import { suggest } from '../../src/features/journey/model/qualities.ts';
import { series, shownIn, thin } from '../../src/features/journey/model/series.ts';
import { mergeDays } from '../../src/features/activity/model/merge.ts';
import { blankAccomplishment, blankRole, saveQualities } from '../../src/features/tracker/model/journal.ts';
import { emptyTracker } from '../../src/features/tracker/model/empty.ts';
import type { Accomplishment } from '../../src/features/tracker/model/journalTypes.ts';
import { parseJournal } from '../../src/features/tracker/model/validateJournal.ts';
import { test } from '../tracker/harness.ts';

const today = '2027-01-15';
const first = { ...blankRole(), id: 'r1', company: 'Orbit', title: 'Engineer', start: '2023-04', end: '2025-06' };
const second = { ...blankRole(), id: 'r2', company: 'orbit ', title: 'Senior Engineer', start: '2025-06' };
const win = (id: string, year: number, over: Partial<Accomplishment> = {}): Accomplishment => ({ ...blankAccomplishment(year), id, title: id, ...over });
const base = { roles: [second, first], accomplishments: [] as Accomplishment[], education: [], days: {}, today };

test('the line starts with education, adds roles and wins, and never goes down', () => {
  const line = journey({ ...base, education: ['Hill College | B.Sc. Physics | Aug 2017 - 2020', 'No dates here'], accomplishments: [win('a', 2024, { month: 3, metric: '2x', strongest: true })] });
  assert.deepEqual(line.map((p) => [p.title, p.on, p.exact, p.total]), [
    ['Started B.Sc. Physics', '2017-08-01', true, 0], ['Finished B.Sc. Physics', '2020-06-01', false, 30],
    ['Engineer', '2023-04-01', true, 50], ['a', '2024-03-01', true, 70], ['Senior Engineer', '2025-06-01', true, 110],
  ]);
});

test('a promotion that is logged and is also a new role counts once, on the date of the role', () => {
  const line = journey({ ...base, accomplishments: [win('Promoted', 2025, { kind: 'promotion' })] });
  assert.deepEqual(line.map((p) => [p.title, p.on, p.exact, p.points]), [['Engineer', '2023-04-01', true, 20], ['Promoted', '2025-06-01', true, 40]]);
});

test('entries without a month are spread inside their year and role, and say so', () => {
  const line = journey({ ...base, accomplishments: ['a', 'b', 'c'].map((id) => win(id, 2023, { roleId: 'r1' })) }).filter((p) => p.kind === 'work');
  assert.ok(line.every((p) => !p.exact && p.on >= '2023-04-01' && p.on <= '2023-12-01'));
  assert.equal(new Set(line.map((p) => p.on)).size, 3);
  assert.deepEqual(journey({ ...base, roles: [], accomplishments: [win('future', 2028), win('later', 2027, { month: 6 })] }), []);
});

test('active days add a point each, up to a cap for each month, and name where they came from', () => {
  const log = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`2026-12-${String(i + 1).padStart(2, '0')}`, { review: 2 }]));
  const days = mergeDays({ ...log, '2027-01-03': {} }, { github: { '2027-01-02': 4, '2027-01-04': 0 } }, today);
  const line = journey({ ...base, roles: [], days });
  assert.deepEqual(line.map((p) => [p.on, p.points, p.detail]), [['2026-12-20', 15, 'this app'], ['2027-01-02', 1, 'GitHub']]);
});

test('the daily value climbs on busy days, slips on quiet ones, and keeps what was earned', () => {
  const days = mergeDays({}, { leetcode: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10), 8])) }, today);
  const v = series(journey({ ...base, days }), days, today);
  const on = (iso: string) => v.find((x) => x.day === dayOf(iso))!;
  assert.equal(v[0].day, dayOf('2023-04-01'));
  assert.ok(on('2026-11-10').change > 0 && on('2026-12-05').change < 0);
  assert.ok(on('2026-11-30').form > 85 && on('2026-12-20').form < 25 && on('2026-12-20').form > 15);
  assert.equal(on('2026-12-20').earned, 75);
  assert.equal(v.at(-1)!.change, 0, 'an unfinished today does not count as a quiet day');
  assert.deepEqual(shownIn(v, { from: dayOf('2026-12-30'), to: dayOf(today) }).length, 17);
  const small = thin(v, 90);
  assert.ok(small.length <= 95 && Math.max(...small.map((x) => x.value)) === Math.max(...v.map((x) => x.value)));
});

test('zooming keeps the day under the pointer in place and stays inside the line', () => {
  const full = { from: 0, to: 1000 };
  const s = zoom(full, 0.5, 250, full);
  assert.deepEqual(s, { from: 125, to: 625 });
  assert.deepEqual([zoom(s, 100, 300, full), pan(s, 900, full), pan(s, -900, full)], [full, { from: 500, to: 1000 }, { from: 0, to: 500 }]);
  assert.equal(clamp({ from: 10, to: 12 }, full).to - clamp({ from: 10, to: 12 }, full).from, 14);
  assert.deepEqual([fullSpan(100, 500), fullSpan(499, 500)], [{ from: 100, to: 500 }, { from: 486, to: 500 }]);
});

test('marks on the axes are round and never too many', () => {
  const years = timeTicks({ from: dayOf('2016-05-01'), to: dayOf(today) }, 6);
  assert.deepEqual(years.map((t) => t.label), ['2018', '2020', '2022', '2024', '2026']);
  assert.deepEqual(timeTicks({ from: dayOf('2026-09-15'), to: dayOf(today) }, 6).map((t) => t.label), ['Oct', 'Nov', 'Dec', '2027']);
  assert.deepEqual(timeTicks({ from: dayOf('2026-12-25'), to: dayOf(today) }, 4).map((t) => t.label), ['25 Dec', '1 Jan', '8 Jan', '15 Jan']);
  assert.deepEqual(valueTicks(0, 240), [0, 50, 100, 150, 200]);
});

test('medals count only confirmed proof, and higher levels need years and recognition', () => {
  const proof = (n: number, years: number[], kind: Accomplishment['kind'] = 'work') => Array.from({ length: n }, (_, i) => win(`${kind}${i}`, years[i % years.length], { kind, qualities: ['ownership'] }));
  const own = (list: Accomplishment[]) => medals(list).find((m) => m.quality === 'ownership')!;
  assert.deepEqual([own([win('x', 2025)]).level, own(proof(1, [2025])).level, own(proof(4, [2025])).level], [0, 1, 2]);
  assert.deepEqual([own(proof(6, [2025])).level, own(proof(6, [2025])).needs], [2, ['proof from 1 more year']]);
  assert.deepEqual(own(proof(9, [2024, 2025, 2026])).needs, ['one that earned a promotion, bonus or award']);
  assert.deepEqual([own([...proof(8, [2024, 2025, 2026]), ...proof(1, [2026], 'award')]).level, own([]).needs], [MEDAL_LEVELS.length - 1, ['1 more proof']]);
});

test('hints come from the words of an entry, and saved answers survive a reload', () => {
  assert.deepEqual(suggest(win('Mentored two new joiners', 2026)), ['mentorship']);
  assert.deepEqual(suggest(win('Led the move to a typed client', 2026, { action: 'Presented it to four teams' })), ['leadership', 'communication']);
  assert.deepEqual(suggest(win('New colours for the page', 2026)), []);
  const d = saveQualities({ a: ['mentorship'], b: [] })({ ...emptyTracker(), accomplishments: [win('a', 2026, { month: 4 }), win('b', 2026), win('c', 2026)] });
  const back = parseJournal(JSON.parse(JSON.stringify({ ...d, accomplishments: [...d.accomplishments, { ...win('d', 2026), month: 13, qualities: ['luck'] }] }))).accomplishments;
  assert.deepEqual(back.map((a) => [a.month, a.qualities]), [[4, ['mentorship']], [undefined, []], [undefined, undefined], [undefined, []]]);
});
