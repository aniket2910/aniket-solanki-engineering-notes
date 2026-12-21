import assert from 'node:assert/strict';
import { blankApplication, blankRound, emptyTracker } from '../../src/features/tracker/model/empty.ts';
import { removeRound, saveApplication, saveRound } from '../../src/features/tracker/model/edits.ts';
import { insights, reached } from '../../src/features/tracker/model/insights.ts';
import { buildDemo } from '../../src/features/tracker/model/demo.ts';
import { upcoming } from '../../src/features/tracker/model/upcoming.ts';
import { parseTracker } from '../../src/features/tracker/model/validate.ts';
import type { Application } from '../../src/features/tracker/model/types.ts';
import { yearsOf } from '../../src/features/tracker/model/years.ts';
import { test } from './harness.ts';

const appWith = (company: string, patch: Partial<Application> = {}): Application => ({ ...blankApplication(), company, ...patch });

test('a new round and its result are logged; rounds stay in date order', () => {
  const a = appWith('Acme');
  const late = { ...blankRound(), kind: 'dsa' as const, on: '2026-03-10' };
  const early = { ...blankRound(), kind: 'screen' as const, on: '2026-03-01' };
  let d = saveApplication(a)(emptyTracker());
  d = saveRound(a.id, late)(d);
  d = saveRound(a.id, early)(d);
  d = saveRound(a.id, { ...late, outcome: 'passed' })(d);
  const saved = d.applications[0];
  assert.deepEqual(saved.rounds.map((r) => r.kind), ['screen', 'dsa']);
  assert.deepEqual(saved.events.filter((e) => e.kind === 'round').map((e) => e.text), ['DSA round', 'Recruiter screen round', 'DSA round: passed']);
  d = removeRound(a.id, early.id)(d);
  assert.equal(d.applications[0].rounds.length, 1);
});

test('how far an application got counts logged rounds', () => {
  assert.equal(reached(appWith('A', { status: 'wishlist' })), 0);
  assert.equal(reached(appWith('B', { status: 'rejected-no-interview' })), 1);
  assert.equal(reached(appWith('C', { status: 'withdrawn', rounds: [{ ...blankRound(), kind: 'dsa' }] })), 3);
  assert.equal(reached(appWith('D', { status: 'offer' })), 4);
});

test('insights: funnel, endings by round, sources and weak topics', () => {
  const q = (topic: 'dsa' | 'react', went?: 'weak' | 'strong') => ({ id: Math.random().toString(), text: 'q', topic, went });
  const apps = [
    appWith('A', { status: 'applied', source: 'linkedin' }),
    appWith('B', { status: 'rejected-after-interview', endedAtRound: 'DSA', source: 'referral', rounds: [{ ...blankRound(), kind: 'dsa', questions: [q('dsa', 'weak'), q('react', 'strong')] }] }),
    appWith('C', { status: 'offer', source: 'referral', rounds: [{ ...blankRound(), kind: 'dsa', outcome: 'passed', questions: [q('dsa', 'weak')] }] }),
  ];
  const r = insights(apps);
  assert.deepEqual(r.funnel.map((f) => f.n), [3, 2, 2, 1]);
  assert.deepEqual(r.endedAt, [['DSA', 1]]);
  assert.deepEqual(r.sources[0], { source: 'referral', label: 'Referral', applied: 2, interviewed: 2 });
  assert.deepEqual(r.topics[0], { topic: 'dsa', label: 'DSA', asked: 2, weak: 2 });
  assert.deepEqual(r.rounds, { total: 2, decided: 1, passed: 1 });
});

test('upcoming lists pending rounds and dated next steps, soonest first', () => {
  const apps = [
    appWith('A', { rounds: [{ ...blankRound(), on: '2026-05-12', time: '15:00' }, { ...blankRound(), on: '2026-05-01', outcome: 'passed' }] }),
    appWith('B', { nextAction: 'Send references', nextActionOn: '2026-05-10' }),
    appWith('C', { status: 'withdrawn', nextAction: 'Ignore me', nextActionOn: '2026-05-11' }),
  ];
  const items = upcoming(apps, '2026-05-05', '2026-06-05');
  assert.deepEqual(items.map((i) => i.app.company), ['B', 'A']);
});

test('old files without rounds import cleanly, and unknown round kinds are tidied', () => {
  const d = parseTracker({ version: 1, targets: [], applications: [{ id: 'x', company: 'A', year: 2026, status: 'applied', rounds: [{ id: 'r', on: '2026-01-01', kind: 'weird', questions: [{ id: 'q', text: 'Two sum', topic: '??' }] }] }] });
  const round = d?.applications[0].rounds[0];
  assert.equal(round?.kind, 'other');
  assert.equal(round?.questions[0].topic, 'other');
  assert.equal(parseTracker({ version: 1, targets: [], applications: [{ id: 'y', company: 'B', year: 2026, status: 'applied' }] })?.applications[0].rounds.length, 0);
});

test('the demo is valid tracker data with every stage in it', () => {
  const demo = buildDemo('2026-06-15');
  assert.deepEqual(parseTracker(demo)?.applications.length, demo.applications.length);
  assert.deepEqual(yearsOf(demo, 2026), [2026, 2025, 2023]); // 2023 from a journal win
  const statuses = new Set(demo.applications.map((a) => a.status));
  assert.equal(statuses.size, 9);
  assert.ok(upcoming(demo.applications, '2026-06-15', '2026-07-15').some((i) => i.kind === 'round'));
  assert.equal(parseTracker(demo)?.stories.filter((s) => s.roundIds.length).length, 2);
  assert.ok(demo.applications.some((a) => a.resume === 'frontend-v2'));
});

test('round steps pair a logged round with its prep stage by name, not by position', async () => {
  const { roundSteps, focusStep } = await import('../../src/features/tracker/model/roundSteps.ts');
  const { blankApplication, blankRound } = await import('../../src/features/tracker/model/empty.ts');
  const step = (name: string, topic: 'behavioural' | 'dsa' | 'system-design') => ({ name, topic, covers: '', questions: [] });
  const app = {
    ...blankApplication(),
    prep: { process: '', tips: [], sources: [], by: 'test', on: '2026-12-01', rounds: [step('HR screen (done)', 'behavioural'), step('Technical Round 1: deep-dive (Mon 22 Dec)', 'dsa'), step('Technical Round 2: system design', 'system-design')] },
    rounds: [{ ...blankRound(), kind: 'other' as const, title: 'Technical Round 1: deep-dive', on: '2026-12-22' }, { ...blankRound(), kind: 'other' as const, title: 'Surprise pairing round', on: '2026-12-23' }],
  };
  const steps = roundSteps(app as never, '2026-12-20');
  assert.deepEqual(steps.map((s) => s.state), ['done', 'scheduled', 'upcoming', 'scheduled']);
  assert.equal(steps[1].round?.title, 'Technical Round 1: deep-dive');
  assert.equal(steps[3].name, 'Surprise pairing round');
  assert.equal(focusStep(steps), steps[1].key);
});
