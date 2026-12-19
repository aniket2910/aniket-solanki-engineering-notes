import assert from 'node:assert/strict';
import { bestMatch, indexFor, wordsOf } from '../../src/features/search/match.ts';
import { asPrep } from '../../src/features/tracker/model/aiParse.ts';
import { blankApplication, emptyTracker } from '../../src/features/tracker/model/empty.ts';
import { cachedPrep, companyKey } from '../../src/features/tracker/model/prepCache.ts';
import { test } from './harness.ts';

const item = (title: string, group = 'DSA problems') => ({ title, subtitle: '', to: `/x/${title}`, group });
const index = indexFor([
  item('Merge K Sorted Lists'),
  item('Merge Two Sorted Lists'),
  item('Two Sum'),
  item('Longest Substring Without Repeating Characters'),
  item('Heap', 'DSA concepts'),
  item('Rate limiter', 'Systems'),
  item('What is the difference between debounce and throttle?', 'Questions'),
]);

test('a reported question finds the note that covers it, and nothing when none fits', () => {
  assert.deepEqual(wordsOf('Merge k sorted lists!'), ['merge', 'k', 'sorted', 'list']);
  assert.equal(bestMatch(index, 'Merge k sorted lists')?.title, 'Merge K Sorted Lists');
  assert.equal(bestMatch(index, 'Given an array, find two numbers that add up to a target (two sum)')?.title, 'Two Sum');
  assert.equal(bestMatch(index, 'Design a rate limiter for an API')?.title, 'Rate limiter');
  assert.equal(bestMatch(index, 'Explain debounce vs throttle')?.title, 'What is the difference between debounce and throttle?');
  assert.equal(bestMatch(index, 'Merge two sorted lists')?.title, 'Merge Two Sorted Lists');
  assert.equal(bestMatch(indexFor([item('Merge Two Sorted Lists')]), 'Merge k sorted lists'), undefined);
  assert.equal(bestMatch(index, 'Tell me about a conflict with your manager'), undefined);
  assert.equal(bestMatch(index, 'Implement a min heap with decrease key'), undefined);
});

test('prep rounds carry difficulty and length, and drop what is not a level', () => {
  const p = asPrep({ process: 'x', rounds: [{ name: 'DSA', covers: 'CoderPad, two mediums', topic: 'dsa', difficulty: 'hard', minutes: 60, questions: [{ text: 'Two sum', url: 'https://leetcode.com/discuss/1' }] }, { name: 'HM', covers: '', topic: 'behavioural', difficulty: 'unknown', minutes: null, questions: [] }], tips: [], sources: [] })!;
  assert.deepEqual([p.rounds[0].difficulty, p.rounds[0].minutes, p.rounds[0].questions[0].url], ['hard', 60, 'https://leetcode.com/discuss/1']);
  assert.deepEqual([p.rounds[1].difficulty, p.rounds[1].minutes], [undefined, undefined]);
});

test('prep is cached per company: another application to it reuses the newest one', () => {
  assert.equal(companyKey('Northwind Labs Pvt. Ltd.'), companyKey('northwind labs'));
  const prep = (on: string) => asPrep({ on, by: 't', process: on, rounds: [], tips: [], sources: [] })!;
  const a = { ...blankApplication(), company: 'Northwind Labs', role: 'Frontend', prep: prep('2026-10-01') };
  const b = { ...blankApplication(), company: 'Northwind Labs Pvt Ltd', role: 'Platform', prep: prep('2026-11-01') };
  const c = { ...blankApplication(), company: 'northwind labs', role: 'SDE-2' };
  const d = { ...emptyTracker(), applications: [a, b, c, { ...blankApplication(), company: 'Orbit', prep: prep('2026-12-01') }] };
  assert.equal(cachedPrep(d, c)?.from.role, 'Platform');
  assert.equal(cachedPrep(d, { ...c, company: 'Acme' }), undefined);
});
