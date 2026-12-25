import assert from 'node:assert/strict';
import { placeOf, rightRole } from '../../server/scout/feeds/match.ts';
import { readBoards } from '../../server/scout/feeds/boards.ts';
import type { Posting } from '../../server/scout/feeds/posting.ts';
import { skillsIn, yearsIn } from '../../server/scout/feeds/readJob.ts';
import { boardFromUrl, boardId, boardsOf, STARTER_BOARDS } from '../../src/features/scout/model/boards.ts';
import { addBoard, removeBoard } from '../../src/features/scout/model/edits.ts';
import { mergeRun } from '../../src/features/scout/model/merge.ts';
import { asLead, emptyScout, parseScout } from '../../src/features/scout/model/parse.ts';
import type { Lead } from '../../src/features/scout/model/types.ts';
import { test } from './harness.ts';

const input = { title: 'SDE-2 Full Stack', skills: ['React', 'Node.js'], locations: ['Bengaluru', 'Remote'], mustHaves: ['Product company'], maxYears: '4', currency: 'INR' };
const at = (location: string, workMode?: Posting['workMode']) => placeOf({ title: '', url: '', location, workMode, postedOn: '', text: '' }, input);

test('boards: every starter is readable and listed once', () => {
  assert.ok(STARTER_BOARDS.length > 100);
  assert.equal(new Set(STARTER_BOARDS.map(boardId)).size, STARTER_BOARDS.length);
  assert.deepEqual(STARTER_BOARDS.find((b) => b.slug === 'HMGroup'), { kind: 'smartrecruiters', slug: 'HMGroup', name: 'H&M', type: 'gcc' });
});

test('boards: a careers link gives its board, other links do not', () => {
  assert.deepEqual(boardFromUrl('https://job-boards.eu.greenhouse.io/groww/jobs/123'), { kind: 'greenhouse', slug: 'groww' });
  assert.deepEqual(boardFromUrl('https://boards.greenhouse.io/embed/job_board?for=acme'), { kind: 'greenhouse', slug: 'acme' });
  assert.equal(boardFromUrl('https://jobs.lever.co.evil.example/acme'), undefined);
  assert.equal(boardFromUrl('https://jobs.lever.co/'), undefined);
});

test('boards: right role, right place', () => {
  for (const t of ['Software Engineer II', 'Senior Full-Stack Engineer', 'SDE 2', 'Frontend Developer', 'Member of Technical Staff']) assert.ok(rightRole(t, input.title), t);
  for (const t of ['Engineering Manager', 'Staff Software Engineer', 'Software Engineer in Test', 'Machine Learning Engineer, Platform', 'Product Manager', 'Software Engineer Intern']) assert.ok(!rightRole(t, input.title), t);
  assert.ok(rightRole('Software Data Engineer', 'Data Engineer'));
  assert.deepEqual([at('Bangalore, KA'), at('Pune, India'), at('In-Office'), at('Hybrid in Santa Clara, CA', 'hybrid')], ['wanted', 'home', undefined, undefined]);
  assert.deepEqual([at('Remote - US', 'remote'), at('Remote', 'remote'), at('Remote, APAC', 'remote'), at('Remote India', 'remote')], [undefined, 'unsure', 'home', 'home']);
});

test('boards: skills and years are read out of a description', () => {
  const text = 'You have 5+ years of software engineering experience and 2-4 years with ReactJS. We use Node, JavaScript, Go, and Redis. Good to have: React Native. Founded 12 years ago.';
  assert.deepEqual(skillsIn(text, ['React', 'Node.js']), ['React', 'Node.js', 'Go', 'JavaScript', 'React Native', 'Redis']);
  assert.deepEqual(skillsIn('React Native and Java. Ready to go anywhere.', ['React']), ['Java', 'React Native']);
  assert.deepEqual([yearsIn(text), yearsIn('3 to 5 yrs experience'), yearsIn('Experience: 4+ years'), yearsIn('A 10 years old company')], [5, 3, 4, undefined]);
});

test('boards: a board is read into leads; one that fails is named and the rest go on', async () => {
  const real = globalThis.fetch;
  const job = (id: number, title: string, name: string) => ({ id, title, location: { name }, absolute_url: `https://job-boards.greenhouse.io/acme/jobs/${id}`, first_published: '2026-12-20T00:00:00Z' });
  globalThis.fetch = (async (u: string) => {
    if (u.includes('/broken/')) return new Response('no', { status: 500 });
    if (/jobs\/\d+$/.test(u)) return Response.json({ content: u.endsWith('/4') ? '&lt;p&gt;8+ years of experience. React&lt;/p&gt;' : '&lt;p&gt;3+ years of experience with React &amp;amp; Redis&lt;/p&gt;' });
    return Response.json({ jobs: [job(1, 'Software Engineer II', 'Bangalore, India'), job(2, 'Software Engineer II', 'London'), job(3, 'Recruiter', 'Bengaluru'), job(4, 'Senior Software Engineer', 'Bengaluru')] });
  }) as typeof fetch;
  try {
    const got: Lead[] = [];
    const boards = [{ kind: 'greenhouse', slug: 'acme', name: 'Acme', type: 'product' }, { kind: 'greenhouse', slug: 'broken', name: 'Broken' }, { kind: 'constructor', slug: 'x', name: 'x' }, { kind: 'lever', slug: '../x', name: 'x' }];
    const out = await readBoards({ ...input, boards }, '2026-12-23', new AbortController().signal, (l) => got.push(...l));
    assert.deepEqual([out.read, out.failed, out.urls.get('greenhouse:acme')?.size], [2, ['Broken'], 4]);
    assert.deepEqual(got.map((l) => [l.company, l.link, l.minYears, l.stack, l.postedOn, l.mustHaves]), [['Acme', 'live', 3, ['React', 'Redis'], '2026-12-20', { 'Product company': true }]]);
  } finally {
    globalThis.fetch = real;
  }
});

test('boards: a later run keeps the rating it had, and a found company is followed unless you removed it', () => {
  const lead = (patch: object) => ({ ...asLead({ company: 'Newco', role: 'SDE', url: 'https://jobs.lever.co/newco/1', ...patch }, '2026-12-23')!, link: 'live' as const });
  const run = (id: string, l: Lead) => ({ id, startedAt: '', by: '', rev: 1, day: '2026-12-24', open: [], closed: [], lanes: [], leads: [l] });
  let d = mergeRun(run('a', lead({ rating: 4.1, salaryMax: 30 })))(emptyScout());
  d = mergeRun(run('b', lead({})))(d);
  assert.deepEqual([d.leads[0].rating, d.leads[0].salaryMax, d.boards.map(boardId)], [4.1, 3_000_000, ['lever:newco']]);
  d = mergeRun(run('c', lead({})))(removeBoard(d.boards[0])(d));
  assert.deepEqual([d.boards, d.removed], [[], ['lever:newco']]);
  d = addBoard({ kind: 'lever', slug: 'newco', name: 'Newco' })(removeBoard(STARTER_BOARDS[0])(d));
  assert.equal(boardsOf(d.boards, d.removed).length, STARTER_BOARDS.length);
  assert.deepEqual(parseScout(JSON.parse(JSON.stringify(d)))?.removed, d.removed);
});
