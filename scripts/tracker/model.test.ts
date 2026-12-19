import assert from 'node:assert/strict';
import { blankApplication, blankTarget, emptyTracker } from '../../src/features/tracker/model/empty.ts';
import { addNote, removeTarget, saveApplication, saveTarget, setStatus } from '../../src/features/tracker/model/edits.ts';
import { assessFit } from '../../src/features/tracker/model/fit.ts';
import { looksGhosted } from '../../src/features/tracker/model/status.ts';
import { parseTracker } from '../../src/features/tracker/model/validate.ts';
import { appYear, yearsOf } from '../../src/features/tracker/model/years.ts';
import { test } from './harness.ts';

const target = { ...blankTarget(2026), title: 'SDE-2', salaryMin: 3_000_000, workModes: ['remote', 'hybrid'] as const, stack: ['React', 'TypeScript'], mustHaves: ['Product company'] };
const t = { ...target, workModes: [...target.workModes] };
const app = (facts: Partial<ReturnType<typeof blankApplication>['facts']>) => {
  const a = blankApplication(t.id);
  return { ...a, company: 'Acme', facts: { ...a.facts, ...facts } };
};

test('everything known and met is a strong fit', () => {
  const r = assessFit(t, app({ salaryMax: 3_500_000, workMode: 'remote', stack: ['react'], mustHaves: { 'Product company': true } }));
  assert.equal(r.fit, 'strong');
});
test('pay below the minimum is below the bar', () => {
  assert.equal(assessFit(t, app({ salaryMax: 2_000_000, workMode: 'remote', stack: ['React'] })).fit, 'below');
});
test('a missed must-have is below the bar', () => {
  assert.equal(assessFit(t, app({ salaryMax: 4_000_000, mustHaves: { 'Product company': false } })).fit, 'below');
});
test('a non-critical miss is borderline', () => {
  const r = assessFit(t, app({ salaryMax: 4_000_000, workMode: 'onsite', stack: ['React'], mustHaves: { 'Product company': true } }));
  assert.equal(r.fit, 'borderline');
});
test('nothing known means no verdict yet; several unknowns are borderline; a hand-set fit wins', () => {
  const a = app({});
  assert.equal(assessFit(t, a).fit, undefined);
  assert.equal(assessFit(t, app({ salaryMax: 4_000_000 })).fit, 'borderline');
  assert.equal(assessFit(t, { ...a, fitOverride: 'strong' }).fit, 'strong');
});
test('no target means no verdict', () => assert.equal(assessFit(undefined, app({})).fit, undefined));

test('status changes are logged, and a rejection keeps its round', () => {
  const a = app({});
  let d = saveApplication(a)(saveTarget(t)(emptyTracker()));
  d = setStatus(a.id, 'rejected-after-interview', 'System design')(d);
  const saved = d.applications[0];
  assert.equal(saved.endedAtRound, 'System design');
  assert.deepEqual(saved.events.map((e) => e.kind), ['created', 'status']);
  assert.match(saved.events[1].text, /at System design/);
  d = addNote(a.id, '  Recruiter called  ')(d);
  assert.equal(d.applications[0].events.at(-1)?.text, 'Recruiter called');
  d = removeTarget(t.id)(d);
  assert.equal(d.applications[0].targetId, undefined);
});
test('ghost check waits for the threshold', () => {
  const a = { ...app({}), appliedOn: '2026-01-01' };
  assert.equal(looksGhosted(a, 21, '2026-01-15'), false);
  assert.equal(looksGhosted(a, 21, '2026-01-25'), true);
  assert.equal(looksGhosted({ ...a, status: 'screening' }, 21, '2026-03-01'), false);
});
test('import rejects other files and repairs old ones', () => {
  assert.equal(parseTracker({ version: 1, items: {} }), null);
  const fixed = parseTracker({ version: 1, targets: [], applications: [{ id: 'x', company: 'A', year: 2025, status: 'applied' }] });
  assert.equal(fixed?.applications[0].facts.stack.length, 0);
  // The old per-application year is dropped; with no dates left it becomes the record's year.
  assert.equal(fixed && appYear(fixed.applications[0]), 2025);
  assert.equal(fixed && 'year' in fixed.applications[0], false);
});

test('years come from dates, newest first, always including this year', () => {
  const d = { ...emptyTracker(), applications: [{ ...blankApplication(), appliedOn: '2024-05-02' }, { ...blankApplication(), appliedOn: undefined, createdAt: '2025-11-30T10:00:00.000Z' }] };
  assert.deepEqual(yearsOf(d, 2027), [2027, 2025, 2024]);
  assert.equal(appYear({ appliedOn: '2028-01-03', createdAt: '2027-12-30T00:00:00.000Z' }), 2028);
  assert.deepEqual(yearsOf(emptyTracker(), 2026), [2026]);
});


