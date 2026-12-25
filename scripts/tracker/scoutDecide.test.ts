import assert from 'node:assert/strict';
import { jobText } from '../../server/scout/feeds/jobText.ts';
import { scout } from '../../server/ai/tasks/scout.ts';
import { ageOf, agoText, daysOld } from '../../src/features/scout/model/age.ts';
import { assessor, focusFrom } from '../../src/features/scout/model/assess.ts';
import { bestOf, compareRows } from '../../src/features/scout/model/compare.ts';
import { accept, hideLead, ignore, setLeadStatus, unavoid } from '../../src/features/scout/model/edits.ts';
import { lessons, suggestions } from '../../src/features/scout/model/learn.ts';
import { mergeRun } from '../../src/features/scout/model/merge.ts';
import { asLead, emptyScout, parseScout } from '../../src/features/scout/model/parse.ts';
import { laneOf, resumeJob } from '../../src/features/scout/model/resumeJob.ts';
import type { HideReason, Lead, ScoutDoc } from '../../src/features/scout/model/types.ts';
import { bucketOf, emptyLeadFilter, filterLeads, groupLeads } from '../../src/features/scout/model/view.ts';
import { blankTarget, isoToday } from '../../src/features/tracker/model/empty.ts';
import { rankFor } from '../../src/features/tracker/model/resume.ts';
import type { Accomplishment } from '../../src/features/tracker/model/types.ts';
import { test } from './harness.ts';

const lead = (company: string, patch: object = {}) => asLead({ company, role: 'Software Engineer', url: `https://${company.toLowerCase().replace(/ /g, '')}.example.com/1`, location: 'Bengaluru', stack: ['React'], ...patch }, '2026-12-23')!;
const target = { ...blankTarget(2026), stack: ['React'], salaryMin: 2_000_000 };
const focus = focusFrom(target, 3);
const docOf = (leads: Lead[]): ScoutDoc => ({ ...emptyScout(), leads });
const rowsOf = (d: ScoutDoc) => d.leads.map(assessor(target, d.focus ?? focus, ['React'], [], '', d.avoid));
const ideas = (d: ScoutDoc) => suggestions(rowsOf(d), d.focus ?? focus, d.avoid, d.ignored, String);
const hide = (d: ScoutDoc, why: HideReason | undefined, ...names: string[]) => d.leads.filter((l) => names.includes(l.company)).reduce((x, l) => hideLead(l, why)(x), d);

test('learn: "not this company" moves its other jobs out of the main list, and can be undone', () => {
  let d = docOf([lead('Acme'), lead('Acme Inc', { role: 'Frontend Engineer' }), lead('Beta')]);
  d = hideLead(d.leads[0], 'company')(d);
  const buckets = () => rowsOf(d).map(bucketOf);
  assert.deepEqual(buckets(), ['hidden', 'skills', 'match']);
  assert.deepEqual(parseScout(JSON.parse(JSON.stringify(d))), d);
  d = setLeadStatus(d.leads[0].id, 'new')(unavoid('companies', 'Acme')(d));
  assert.deepEqual([buckets(), d.leads[0].hiddenFor], [['match', 'match', 'match'], undefined]);
});

test('learn: a skill is suggested after two jobs, counts what it moves, and does nothing until accepted', () => {
  const java = { stack: ['React', 'Java'] };
  let d = docOf([lead('A', java), lead('B', java), lead('C', java), lead('D')]);
  assert.deepEqual(ideas(hide(d, 'skills', 'A')), []);
  d = hide(d, 'skills', 'A', 'B');
  const [idea] = ideas(d);
  assert.deepEqual([idea.id, idea.moves, bucketOf(rowsOf(d)[2])], ['skills:Java', 1, 'match']);
  assert.deepEqual(ideas(ignore(idea.id)(d)), []);
  assert.deepEqual(ideas(setLeadStatus(d.leads[2].id, 'saved', 'x')(d)), [], 'you saved a Java job, so Java is not the problem');
  d = accept(idea.change, focus)(d);
  assert.deepEqual([rowsOf(d).map(bucketOf), ideas(d)], [['hidden', 'hidden', 'skills', 'match'], []]);
});

test('learn: pay, seniority, title words and places', () => {
  const d = docOf([lead('A', { salaryMax: 28, minYears: 4, role: 'CRM Engineer' }), lead('B', { salaryMax: 30, minYears: 4, role: 'Senior CRM Developer' }), lead('C', { salaryMax: 60, minYears: 2 })]);
  const of = (why: HideReason) => ideas(hide(d, why, 'A', 'B'))[0];
  assert.deepEqual(of('pay').change, { focus: { salaryMin: 3_100_000 } });
  assert.deepEqual(of('senior').change, { focus: { maxYears: 3 } });
  assert.deepEqual(of('role').change, { avoid: 'words', value: 'crm' });
  assert.deepEqual([of('place').change, of('place').moves], [{ avoid: 'places', value: 'Bengaluru' }, 1]);
  assert.deepEqual(accept(of('pay').change, focus)(d).focus, { ...focus, salaryMin: 3_100_000 });
  assert.deepEqual(ideas(hide(d, undefined, 'A', 'B')), []);
});

test('learn: a later run keeps the reason, and the web search is told about it', () => {
  let d = hide(docOf([lead('Acme', { role: 'CRM Engineer' })]), 'company', 'Acme');
  d = mergeRun({ id: 'r', startedAt: '2026-12-24T03:00:00Z', day: '2026-12-24', by: 'x', rev: 1, lanes: [], open: [], closed: [], leads: [lead('Acme', { role: 'CRM Engineer' })] })(d);
  assert.deepEqual([d.leads[0].status, d.leads[0].hiddenFor], ['hidden', 'company']);
  const prompt = scout.prompt({ ...lessons(d.leads, d.avoid), today: '2026-12-24' });
  assert.ok(prompt.includes('Never list these: companies: Acme.') && prompt.includes('CRM Engineer at Acme (not this company)'));
  assert.ok(!scout.prompt({ ...lessons([], emptyScout().avoid) }).includes('Never list'));
});

test('age: fresh jobs come first, whatever the pay, and jobs with no date come last', () => {
  const ago = (n: number) => isoToday(new Date(Date.now() - n * 86_400_000));
  const rows = rowsOf(docOf([lead('Old', { postedOn: ago(120), salaryMax: 90 }), lead('Undated', { salaryMax: 90 }), lead('Week', { postedOn: ago(7) }), lead('Today', { postedOn: ago(0) }), lead('Month', { postedOn: ago(20) })]));
  const all = filterLeads(rows, emptyLeadFilter());
  assert.deepEqual(all.map((r) => r.lead.company), ['Today', 'Week', 'Month', 'Old', 'Undated']);
  assert.deepEqual(groupLeads(all, 'age').map((g) => [g.key, g.rows.length]), [['fresh', 2], ['recent', 1], ['old', 1], ['unknown', 1]]);
  assert.deepEqual(filterLeads(rows, { ...emptyLeadFilter(), posted: '14' }).map((r) => r.lead.company), ['Today', 'Week']);
  assert.deepEqual([8, 31, 60, 61].map((n) => ageOf({ postedOn: ago(n) })), ['recent', 'older', 'older', 'old']);
  assert.deepEqual([daysOld({ postedOn: '2026-12-25' }, '2026-12-23'), ...[0, 1, 6, 20, 121].map(agoText)], [0, 'today', 'yesterday', '6 days ago', '2 weeks ago', '3 months ago']);
});

test('compare: best is marked only when one is clearly ahead', () => {
  assert.deepEqual([bestOf([1, 3, 2]), bestOf([2, 2]), bestOf([5, undefined]), bestOf([3, 3, 1])], [[false, true, false], [false, false], [false, false], [true, true, false]]);
  const rows = compareRows(rowsOf(docOf([lead('A', { salaryMax: 30, rating: 4.2, stack: ['React', 'Go'] }), lead('B', { salaryMax: 45 })])));
  const row = (label: string) => rows.find((r) => r.label === label)!.cells;
  assert.deepEqual(row('Pay a year').map((c) => [c.text, c.best]), [['₹30L', false], ['₹45L', true]]);
  assert.deepEqual(row('Employee rating').map((c) => [c.text, c.best]), [['4.2 out of 5', false], ['Not known', false]]);
  assert.deepEqual(row('Skills you have').map((c) => c.best), [false, true]);
  const dollars = compareRows(rowsOf(docOf([lead('A', { salaryMax: 30 }), lead('B', { salaryMax: 90000, currency: 'USD' })])));
  assert.ok(dollars.find((r) => r.label === 'Pay a year')!.cells.every((c) => !c.best));
});

test('resume: a job ranks your bullets by its skills, however they are spelled', () => {
  const acc = (id: string, skills: string[]) => ({ id, kind: 'work', skills, lanes: ['frontend'], year: 2025, strongest: false }) as unknown as Accomplishment;
  const accs = [acc('css', ['CSS']), acc('react', ['React.js'])];
  const job = resumeJob(lead('Acme', { role: 'Front-end Engineer', stack: ['ReactJS'] }), accs);
  assert.deepEqual([job.lane, rankFor(accs, job, job.lane)[0].acc.id], ['frontend', 'react']);
  assert.deepEqual(['Full Stack Engineer (Frontend)', 'Backend Engineer', 'SDE II'].map(laneOf), ['fullstack', 'backend', 'fullstack']);
});

test('resume: a posting is read from its board, and a link with no board is left to the page reader', async () => {
  const real = globalThis.fetch;
  const url = 'https://jobs.ashbyhq.com/Acme/1';
  globalThis.fetch = (async () => Response.json({ jobs: [{ title: 'SDE', jobUrl: url, descriptionPlain: 'We need React.' }] })) as typeof fetch;
  try {
    assert.equal(await jobText(url), 'We need React.');
    assert.equal(await jobText('https://jobs.ashbyhq.com/Acme/2'), '');
    assert.equal(await jobText('https://acme.example.com/1', 'nope:acme'), '');
  } finally {
    globalThis.fetch = real;
  }
});
