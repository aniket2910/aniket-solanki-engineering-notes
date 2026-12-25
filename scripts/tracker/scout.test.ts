import assert from 'node:assert/strict';
import type { AiSettings } from '../../server/ai/config.ts';
import type { Ask, Provider } from '../../server/ai/provider.ts';
import { checkLink } from '../../server/scout/checkLink.ts';
import { lanesFor } from '../../server/scout/lanes.ts';
import { startRun, stopRun } from '../../server/scout/run.ts';
import { assessor, focusFrom, yearsWorked } from '../../src/features/scout/model/assess.ts';
import { setLeadStatus, toApplication } from '../../src/features/scout/model/edits.ts';
import { mergeRun } from '../../src/features/scout/model/merge.ts';
import { asLead, emptyScout, parseScout } from '../../src/features/scout/model/parse.ts';
import { compareSkills, profileSkills } from '../../src/features/scout/model/skills.ts';
import type { ScoutRun } from '../../src/features/scout/model/types.ts';
import { bucketOf, emptyLeadFilter, filterLeads, groupLeads } from '../../src/features/scout/model/view.ts';
import { blankApplication, blankTarget } from '../../src/features/tracker/model/empty.ts';
import { test } from './harness.ts';

const raw = (patch: object = {}) => ({ company: 'Acme', role: 'SDE II', url: 'https://acme.example.com/jobs/1', location: 'Bangalore, India', workMode: 'hybrid', companyType: 'product', salaryMin: 28, salaryMax: 40, payStated: false, paySource: 'Levels.fyi', rating: 4.12, stack: ['ReactJS', 'Node', 'Go'], minYears: 3, mustHaves: [{ item: 'Product company', answer: 'yes' }], dealBreakers: [{ item: 'Bond period', answer: 'unknown' }], ...patch });
const lead = (patch: object = {}) => asLead(raw(patch), '2026-12-23')!;
const target = { ...blankTarget(2026), title: 'SDE-2', salaryMin: 2_000_000, stack: ['React', 'Node.js'], locations: ['Bengaluru'], mustHaves: ['Product company'] };
const settings = { provider: 'claude-code', prefilter: false, embedModel: '' } as AiSettings;
const until = async (ok: () => boolean) => {
  for (let i = 0; i < 200 && !ok(); i++) await new Promise((r) => setTimeout(r, 10));
  assert.ok(ok(), 'timed out');
};

test('scout: a lead is cleaned: lakhs become rupees, bad links and unknown answers are dropped', () => {
  const l = lead();
  assert.deepEqual([l.salaryMin, l.salaryMax, l.rating, l.location], [2_800_000, 4_000_000, 4.1, 'Bengaluru, India']);
  assert.deepEqual([l.mustHaves, l.dealBreakers], [{ 'Product company': true }, {}]);
  assert.equal(asLead(raw({ url: 'javascript:alert(1)' }), '2026-12-23'), undefined);
  assert.equal(lead({ rating: 9 }).rating, undefined);
});

test('scout: skills match however they are spelled', () => {
  const mine = profileSkills(['Backend: Node.js, REST APIs', 'Languages: JavaScript (ES6+)', 'Cloud: AWS (S3, EKS), Docker']);
  assert.deepEqual(mine, ['Node.js', 'REST APIs', 'JavaScript', 'AWS', 'S3', 'EKS', 'Docker']);
  assert.deepEqual(compareSkills(['NodeJS', 'js', 'REST API', 'Java'], mine), { have: ['NodeJS', 'js', 'REST API'], missing: ['Java'] });
});

test('scout: a broken preference moves a job out of the main list, an unknown one does not', () => {
  const check = assessor(target, focusFrom(target, 3.5), ['React', 'Node.js'], [{ ...blankApplication(), company: 'ACME Inc.', status: 'rejected-no-interview' }]);
  const good = check(lead());
  assert.deepEqual([good.matches, good.have, good.missing, good.applied?.company], [true, ['ReactJS', 'Node'], ['Go'], 'ACME Inc.']);
  assert.equal(check(lead({ salaryMin: null, salaryMax: null, minYears: null })).matches, true);
  for (const bad of [{ salaryMin: 12, salaryMax: 18 }, { location: 'Chennai' }, { minYears: 6 }, { stack: ['Java'] }]) assert.equal(bucketOf(check(lead(bad))), 'skills', JSON.stringify(bad));
  assert.equal(yearsWorked([{ start: '2022-01', end: '2023-01' }, { start: '2024-01', end: '2025-07' }] as never), 2.5);
});

test('scout: filters and groups', () => {
  const rows = [lead(), lead({ company: 'Beta', companyType: 'service', url: 'https://b.example.com/1', salaryMax: 60 }), lead({ company: 'Gamma', companyType: 'unknown', url: 'https://g.example.com/1', salaryMin: null, salaryMax: null })].map(assessor(target, focusFrom(target, 3), [], []));
  const all = filterLeads(rows, emptyLeadFilter());
  assert.deepEqual(groupLeads(all, 'type').map((g) => g.title), ['Product companies', 'Service companies', 'Company type not known']);
  assert.deepEqual(filterLeads(rows, { ...emptyLeadFilter(), minPay: '3000000', sortBy: 'pay' }).map((a) => a.lead.company), ['Beta', 'Acme']);
  assert.deepEqual(filterLeads(rows, { ...emptyLeadFilter(), skill: 'react', type: 'service' }).map((a) => a.lead.company), ['Beta']);
});

test('scout: a second run refreshes a job but keeps your choice, and saves the same run once', () => {
  const run = (id: string, leads: ScoutRun['leads']): ScoutRun => ({ id, startedAt: '2026-12-23T05:00:00Z', by: 'x', rev: 1, day: '2026-12-24', open: [], closed: [], lanes: [], leads });
  let d = mergeRun(run('a', [lead()]))(emptyScout());
  d = setLeadStatus(d.leads[0].id, 'hidden')(d);
  d = mergeRun(run('b', [{ ...lead({ salaryMax: 45 }), seenOn: '2026-12-24' }, lead({ company: 'Beta', url: 'https://b.example.com/1' })]))(d);
  d = mergeRun(run('b', [lead({ company: 'Beta', url: 'https://b.example.com/1' })]))(d);
  assert.deepEqual(d.runs.map((r) => [r.id, r.fresh]), [['b', 1], ['a', 1]]);
  assert.deepEqual([d.leads.length, d.leads.find((l) => l.company === 'Acme')?.status, d.leads.find((l) => l.company === 'Acme')?.salaryMax], [2, 'hidden', 4_500_000]);
  assert.deepEqual(parseScout(JSON.parse(JSON.stringify(d))), d);
  const app = toApplication(d.leads[0], 't1');
  assert.deepEqual([app.status, app.targetId, app.appliedOn], ['wishlist', 't1', undefined]);
});

test('scout: one search per place plus one outside the preferences', () => {
  assert.deepEqual(lanesFor({ locations: ['Bengaluru', 'Remote'], workModes: ['hybrid'] }).map((l) => l.name), ['Bengaluru', 'Remote', 'Outside my preferences']);
  assert.deepEqual(lanesFor({}).map((l) => l.name), ['Anywhere', 'Outside my preferences']);
});

test('scout: a run drops closed and repeated jobs, survives a failed search, and can be stopped', async () => {
  const asks: Ask[] = [];
  const provider: Provider = {
    by: 'fake',
    web: true,
    ask: async (q) => {
      asks.push(q);
      if (q.prompt.startsWith('Jobs, one per line')) return { data: { companies: [{ company: 'Acme', rating: 4.4, ratingSource: 'AmbitionBox', jobs: [{ role: 'SDE II', salaryMin: 30, salaryMax: 50 }] }] }, sources: [] };
      if (q.prompt.includes('miss one of the other')) throw new Error('usage limit');
      return { data: { leads: [raw({ rating: null, salaryMin: 28 }), raw({ company: 'Shut', url: 'https://shut.example.com/1' })] }, sources: [] };
    },
  };
  const input = { locations: ['Bengaluru', 'Hyderabad'], skills: ['React'], currency: 'INR' };
  const run = startRun(input, settings, provider, async (url) => (url.includes('shut') ? 'gone' : 'live'));
  assert.equal(startRun(input, settings, provider), run, 'a second click joins the same run');
  await until(() => !!run.finishedAt);
  assert.deepEqual(run.leads.map((l) => [l.company, l.link]), [['Acme', 'live']]);
  assert.deepEqual(run.lanes.map((l) => [l.state, l.closed]), [['done', 1], ['done', 1], ['failed', 0], ['done', 0]]);
  assert.deepEqual([run.leads[0].rating, run.leads[0].salaryMax], [4.4, 4_000_000], 'the rating is added, pay already known stays');
  assert.ok(asks[0].signal && asks[0].timeoutMs);

  const slow: Provider = { ...provider, ask: () => new Promise(() => undefined) };
  const second = startRun(input, settings, slow);
  stopRun();
  await until(() => !!second.finishedAt);
  assert.ok(second.lanes.every((l) => l.state === 'stopped'));
  assert.throws(() => startRun(input, settings, { ...provider, web: false }), /search the web/);
  assert.throws(() => startRun(input, settings, null), /Add a company board/);
});

test('scout: links are read for closed roles, and redirects to a private address are not followed', async () => {
  const real = globalThis.fetch;
  const asked: string[] = [];
  const pages: Record<string, () => Response> = {
    '/open': () => new Response('<h1>Software Engineer II</h1>'),
    '/closed': () => new Response('<h1>Software Engineer II</h1><p>This position has been filled.</p>'),
    '/shell': () => new Response('<div id="root"></div>'),
    '/404': () => new Response('', { status: 404 }),
    '/greenhouse': () => new Response('', { status: 302, headers: { location: '/acme?error=true' } }),
    '/inside': () => new Response('', { status: 302, headers: { location: 'http://127.0.0.1:5180/api/tracker' } }),
  };
  globalThis.fetch = (async (u: URL) => (asked.push(u.href), pages[u.pathname]())) as typeof fetch;
  try {
    const states = await Promise.all(Object.keys(pages).map((p) => checkLink(`https://jobs.example.com${p}`, 'Software Engineer II')));
    assert.deepEqual(states, ['live', 'gone', 'unknown', 'gone', 'gone', 'unknown']);
    assert.ok(!asked.some((u) => u.includes('127.0.0.1')));
  } finally {
    globalThis.fetch = real;
  }
});
