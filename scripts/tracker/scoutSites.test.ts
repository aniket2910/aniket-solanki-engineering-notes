import assert from 'node:assert/strict';
import { checkLink } from '../../server/scout/checkLink.ts';
import { readSites } from '../../server/scout/feeds/readSites.ts';
import type { Site, SitePosting } from '../../server/scout/feeds/sites.ts';
import { SITES } from '../../server/scout/feeds/sites.ts';
import { startRun } from '../../server/scout/run.ts';
import type { AiSettings } from '../../server/ai/config.ts';
import type { Lead } from '../../src/features/scout/model/types.ts';
import { test } from './harness.ts';

const input = { title: 'SDE-2', skills: ['React', 'Node.js'], locations: ['Bengaluru'], mustHaves: ['Product company'], dealBreakers: ['Staffing company'], maxYears: '4', currency: 'INR' };
const job = (company: string, patch: Partial<SitePosting> = {}): SitePosting => ({ company, title: 'Software Engineer', url: `https://x.example.com/${company}`, location: 'Bengaluru, India', postedOn: '2026-12-20', text: 'React. 3+ years of experience.', ...patch });
const site = (name: string, search: Site['search']): Site => ({ name, search });
const run = async (...sites: Site[]) => {
  const got: Lead[] = [];
  const out = await readSites(input, '2026-12-23', new AbortController().signal, (l) => got.push(...l), sites);
  return { got, out };
};

test('sites: every skill is searched, a job found twice counts once, and a site that is down does not stop the rest', async () => {
  const asked: string[] = [];
  const { got, out } = await run(site('Good', async (skill) => (asked.push(skill), [job('Acme'), job('Far', { location: 'Berlin' }), job('Stale', { postedOn: '2026-05-01' }), job('Old hand', { text: 'React. 9+ years of experience.' })])), site('Down', () => Promise.reject(new Error('no'))));
  assert.deepEqual([asked, got.map((l) => [l.company, l.source]), out.failed], [['React', 'Node.js'], [['Acme', 'Good']], ['Down']]);
});

test('sites: client work is marked as a service job; "our clients" is not client work', async () => {
  const { got } = await run(site('S', async (skill) => (skill === 'React' ? [job('A', { text: 'React. Our client is one of the largest banks in the UAE.' }), job('B', { text: 'React. Our clients love the product.' }), job('Capgemini', { title: 'Software Engineer (Contract)' })] : [])));
  assert.deepEqual(got.map((l) => [l.companyType, l.mustHaves['Product company'], l.dealBreakers['Staffing company']]), [['service', false, true], [undefined, undefined, undefined], ['service', false, undefined]]);
  assert.equal(got[2].concern, 'A contract role, not a permanent one.');
});

test('sites: each site’s own answer is read correctly', async () => {
  const real = globalThis.fetch;
  globalThis.fetch = (async (u: string | URL) => {
    const url = String(u);
    if (url.includes('himalayas.app/jobs/api/companies')) return new Response('{}', { status: url.endsWith('closed') ? 410 : 200 });
    if (url.includes('himalayas')) return Response.json({ jobs: [{ title: 'SDE', companyName: 'H', guid: 'https://himalayas.app/companies/h/jobs/sde', locationRestrictions: ['India'], pubDate: 1797723837, minSalary: 2000000, maxSalary: 3000000, salaryPeriod: 'annual', currency: 'INR', description: '<p>React</p>' }] });
    if (url.includes('workable')) return Response.json({ jobs: [{ title: 'SDE', url: 'https://jobs.workable.com/view/1', locations: ['TELECOMMUTE', 'India'], workplace: 'remote', created: '2026-12-10T10:00:00Z', company: { title: 'W' }, description: 'React' }] });
    if (url.includes('smartrecruiters')) return Response.json({ content: [{ id: '7', name: 'SDE', company: { identifier: 'Sr', name: 'S' }, location: { country: 'in', city: 'Pune' }, shortLocation: 'Pune, India', releasedDate: '2026-12-22T10:00:00Z' }, { id: '8', name: 'SDE', location: { country: 'fr' } }] });
    return Response.json({ jobs: [{ title: 'SDE', job_path: '/en/jobs/9/sde', normalized_location: 'Bengaluru, Karnataka, IND', posted_date: 'December  2, 2026', description: 'React' }] });
  }) as typeof fetch;
  try {
    const all = (await Promise.all(SITES.map((s) => s.search('React', input)))).map((x) => x.map((p) => [p.company, p.url, p.location, p.workMode, p.postedOn, p.pay?.max]));
    assert.deepEqual(all, [
      [['H', 'https://himalayas.app/companies/h/jobs/sde', 'India', 'remote', '2026-12-19', 3000000]],
      [['W', 'https://jobs.workable.com/view/1', 'India', 'remote', '2026-12-10', undefined]],
      [['S', 'https://jobs.smartrecruiters.com/Sr/7', 'Pune, India', undefined, '2026-12-22', undefined]],
      [['Amazon', 'https://www.amazon.jobs/en/jobs/9/sde', 'Bengaluru, Karnataka, India', undefined, '2026-12-02', undefined]],
    ]);
    assert.deepEqual([await checkLink('https://himalayas.app/companies/h/jobs/sde', 'SDE'), await checkLink('https://himalayas.app/companies/h/jobs/closed', 'SDE')], ['live', 'gone']);
  } finally {
    globalThis.fetch = real;
  }
});

test('sites: a run without Claude or company boards still searches the sites', async () => {
  const noBoards = async () => ({ read: 0, failed: [], urls: new Map() });
  const r = startRun({ ...input, sites: true }, {} as AiSettings, null, async () => 'live', noBoards, async (_i, _t, _s, found) => (found([], 1, 1), { failed: ['Down'] }));
  for (let i = 0; i < 100 && !r.finishedAt; i++) await new Promise((ok) => setTimeout(ok, 5));
  assert.deepEqual(r.lanes.map((l) => [l.name, l.state, l.note]), [['Job sites', 'done', '0 more found, no answer from Down']]);
});
