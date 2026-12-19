import assert from 'node:assert/strict';
import { blankApplication, blankTarget, emptyTracker } from '../../src/features/tracker/model/empty.ts';
import {
  blankAccomplishment,
  blankResume,
  blankRole,
  removeAccomplishment,
  removeRole,
  saveAccomplishment,
  saveRole,
  saveStory,
  storyFrom,
  toggleStoryRound,
} from '../../src/features/tracker/model/journal.ts';
import { asBullets, bulletOf, rankFor, resumeUsage } from '../../src/features/tracker/model/resume.ts';
import { parseTracker } from '../../src/features/tracker/model/validate.ts';
import { yearsOf } from '../../src/features/tracker/model/years.ts';
import { test } from './harness.ts';

const acc = (title: string, patch = {}) => ({ ...blankAccomplishment(2025), title, ...patch });

test('removing a role or an accomplishment keeps what hangs off it, unlinked', () => {
  const role = { ...blankRole(), company: 'Acme' };
  const a = acc('Cut load time', { roleId: role.id });
  let d = saveAccomplishment(a)(saveRole(role)(emptyTracker()));
  d = saveStory(storyFrom(a))(d);
  d = removeRole(role.id)(d);
  assert.equal(d.accomplishments[0].roleId, undefined);
  d = removeAccomplishment(a.id)(d);
  assert.equal(d.stories.length, 1);
  assert.equal(d.stories[0].accomplishmentId, undefined);
  assert.deepEqual(yearsOf(d, 2026), [2026]); // the 2025 win is gone, so is 2025
});

test('a story starts from its accomplishment, and rounds toggle on and off', () => {
  const a = acc('Led the migration', { situation: 'Legacy app', action: 'Planned it', result: 'Shipped early.', metric: '0 incidents' });
  const s = storyFrom(a);
  assert.equal(s.result, 'Shipped early. 0 incidents');
  let d = saveStory(s)(emptyTracker());
  d = toggleStoryRound(s.id, 'r1')(d);
  assert.deepEqual(d.stories[0].roundIds, ['r1']);
  d = toggleStoryRound(s.id, 'r1')(d);
  assert.deepEqual(d.stories[0].roundIds, []);
});

test('bullets: the written one wins, otherwise action and result', () => {
  assert.equal(bulletOf(acc('X', { bullet: 'Wrote it myself' })), 'Wrote it myself');
  assert.equal(bulletOf(acc('X', { action: 'Rebuilt the cache layer.', result: 'Halved API latency', metric: 'p95 800ms → 380ms' })), 'Rebuilt the cache layer. Halved API latency (p95 800ms → 380ms).');
  assert.equal(asBullets([acc('Only a title')]), '• Only a title.');
});

test('ranking for a target: shared skills, then the star, then recency', () => {
  const t = { ...blankTarget(2026), stack: ['React', 'TypeScript'] };
  const list = [acc('Old star', { strongest: true, skills: ['Go'] }), acc('Match two', { skills: ['react', 'TypeScript'] }), acc('Match one', { skills: ['React'] })];
  const ranked = rankFor(list, t);
  assert.deepEqual(ranked.map((r) => r.acc.title), ['Match two', 'Match one', 'Old star']);
  assert.deepEqual(ranked[0].matched, ['react', 'TypeScript']);
});

test('resume versions count the applications that used them by name', () => {
  const r = { ...blankResume(), name: 'frontend-v3' };
  const apps = [
    { ...blankApplication(), company: 'A', resume: 'Frontend-V3', status: 'interviewing' as const },
    { ...blankApplication(), company: 'B', resume: 'frontend-v3', status: 'rejected-no-interview' as const },
    { ...blankApplication(), company: 'C', resume: 'backend-v1' },
  ];
  const [u] = resumeUsage([r], apps);
  assert.equal(u.apps.length, 2);
  assert.equal(u.interviewed, 1);
});

test('journal survives an import round trip, and old files get empty lists', () => {
  const d = saveAccomplishment(acc('Kept'))(emptyTracker());
  assert.equal(parseTracker(JSON.parse(JSON.stringify(d)))?.accomplishments[0].title, 'Kept');
  const old = parseTracker({ version: 1, targets: [], applications: [] });
  assert.deepEqual([old?.roles, old?.stories, old?.resumes], [[], [], []]);
});
