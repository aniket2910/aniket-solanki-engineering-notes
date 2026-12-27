import assert from 'node:assert/strict';
import { boosts, interviewsAhead, nextFocus } from '../../src/features/plan/model/focus.ts';
import { blankRound, blankApplication } from '../../src/features/tracker/model/empty.ts';
import type { Application } from '../../src/features/tracker/model/types.ts';
import { test } from '../tracker/harness.ts';
import { item } from './fixtures.ts';

const today = '2027-01-01';
const app = (over: Partial<Application>): Application => ({ ...blankApplication(), id: 'a1', company: 'Orbit', status: 'interviewing', ...over });
const own = { id: 'i1', company: 'orbit', kind: 'system-design' as const, on: '2027-01-04' };

test('interviews come from Track and from the plan, once each, soonest first', () => {
  const round = { ...blankRound(), id: 'r1', kind: 'dsa' as const, on: '2027-01-04' };
  const later = { ...own, id: 'i2', company: 'Northwind', on: '2027-01-20' };
  const ahead = interviewsAhead([later, own, { ...own, id: 'old', on: '2026-12-01' }], [app({ rounds: [round] })], today);
  assert.deepEqual(ahead.map((i) => [i.id, i.fromTrack]), [['r1', true], ['i2', false]]);
  assert.equal(nextFocus(ahead, today)?.id, 'r1');
  assert.equal(nextFocus(interviewsAhead([later], [], '2027-01-05'), '2027-01-05'), undefined, 'more than a week away');
});

test('reported questions lead, then likely ones, then what went badly, and gaps in the notes are kept', () => {
  const catalog = [item('coin', 'dp', 'dsa', { title: 'Coin Change' }), item('shard', 'db', 'design', { title: 'Database sharding' }), item('mine', 'answers/a1', 'speaking')];
  const prep = { on: today, by: 'test', process: '', tips: [], sources: [], rounds: [{ name: 'System design', covers: '', topic: 'system-design' as const, questions: [{ text: 'Design a live classroom → Expect: sockets' }, { text: 'Coin change', url: 'https://example.com' }] }] };
  const weak = { ...blankRound(), on: '2026-12-01', outcome: 'failed' as const, questions: [{ id: 'q', text: 'What is database sharding?', topic: 'system-design' as const, went: 'weak' as const }] };
  const out = boosts(own, [app({ prep, rounds: [weak] })], catalog);
  assert.deepEqual(out.map((b) => b.reason), ['reported', 'likely', 'missed', 'yours']);
  assert.deepEqual([out[0].item.id, out[2].item.id, out[3].item.id], ['coin', 'shard', 'mine']);
  assert.deepEqual([out[1].item.title, out[1].item.answer, out[1].item.kind], ['Design a live classroom', 'Expect: sockets', 'asked']);
});

test('a topic that went badly finds the page that covers it, and vague words find nothing', () => {
  const catalog = [item('scale', 'db', 'design', { title: 'Sharding a database', about: 'Growing a database: replication, partitioning and sharding' }), item('key', 'db', 'design', { title: 'Keys', about: 'Every key and lag' })];
  const review = { on: today, by: 'test', strengths: [], gaps: [], revise: [{ topic: 'system-design' as const, what: 'Sharding (range, hash) versus replication. Lag' }] };
  const out = boosts(own, [app({ rounds: [{ ...blankRound(), on: '2026-12-01', review }] })], catalog);
  assert.deepEqual(out.map((b) => [b.item.id, b.reason]), [['scale', 'missed']]);
});

test('a reported question finds a note by the other names it is asked under', () => {
  const a = app({ rounds: [{ ...blankRound(), id: 'r1', on: '2027-01-02', questions: [{ id: 'q', text: 'Design Splitwise', topic: 'system-design' as const, went: 'weak' as const }] }] });
  const note = item('split', 'classic', 'design', { title: 'Design an app to split expenses', also: ['Design Splitwise.'] });
  assert.deepEqual(boosts({ id: 'i', company: 'Orbit', kind: 'system-design', on: '2027-01-04' }, [a], [note]).map((b) => b.item.id), ['split']);
});
