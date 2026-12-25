import assert from 'node:assert/strict';
import type { Checked } from '../../server/scout/checkLink.ts';
import { recheck } from '../../server/scout/recheck.ts';
import { changeText, isDue, newsText } from '../../src/features/scout/model/daily.ts';
import { setDaily, setLeadStatus } from '../../src/features/scout/model/edits.ts';
import { mergeRun } from '../../src/features/scout/model/merge.ts';
import { asLead, emptyScout, parseScout } from '../../src/features/scout/model/parse.ts';
import type { Lead, RunNote, ScoutRun } from '../../src/features/scout/model/types.ts';
import { test } from './harness.ts';

const lead = (company: string, patch: object = {}) => asLead({ company, role: 'SDE', url: `https://${company.toLowerCase()}.example.com/1`, ...patch }, '2026-12-23')!;
const run = (id: string, leads: Lead[], patch: Partial<ScoutRun> = {}): ScoutRun => ({ id, startedAt: '2026-12-24T03:30:00Z', day: '2026-12-24', by: 'x', rev: 1, lanes: [], leads, open: [], closed: [], ...patch });
const note = (at: Date): RunNote => ({ id: 'r', at: at.toISOString(), by: '', found: 0, fresh: 0, closed: 0, paid: 0, rev: 1 });

test('daily: due once a day, from the set time, unless you already ran it today', () => {
  const daily = { at: '09:00', lastOn: '' };
  const [early, late] = [new Date(2026, 11, 24, 8, 59), new Date(2026, 11, 24, 14, 0)];
  assert.deepEqual([isDue(daily, undefined, early), isDue(daily, undefined, late), isDue(null, undefined, late)], [false, true, false]);
  assert.equal(isDue({ ...daily, lastOn: '2026-12-24' }, undefined, late), false);
  assert.equal(isDue({ ...daily, lastOn: '2026-12-23' }, note(new Date(2026, 11, 23, 9, 0)), late), true);
  assert.equal(isDue(daily, note(new Date(2026, 11, 24, 0, 30)), late), false, 'half past midnight is already today');
});

test('daily: what changed, in words', () => {
  assert.equal(changeText({ ...note(new Date()), fresh: 6, closed: 2, paid: 1 }), '6 new, 2 closed, 1 pay change');
  assert.equal(changeText(note(new Date())), 'nothing new');
  assert.deepEqual(newsText(1, 1), { title: 'Job Scout: 1 new job', body: '1 matches your preferences.' });
});

test('changes: a closed job is marked, counted once, and opens again when it is found again', () => {
  let d = mergeRun(run('a', [lead('Acme'), lead('Beta')]))(emptyScout());
  d = setLeadStatus(d.leads[0].id, 'saved', 'app1')(d);
  const gone = run('b', [], { closed: [lead('Acme').id], open: [lead('Beta').id], day: '2026-12-25' });
  d = mergeRun(gone)(mergeRun(gone)(d));
  const acme = () => d.leads.find((l) => l.company === 'Acme')!;
  assert.deepEqual([acme().closedOn, acme().status, d.runs[0].closed, d.leads.find((l) => l.company === 'Beta')?.seenOn], ['2026-12-25', 'saved', 1, '2026-12-25']);
  d = mergeRun(run('c', [lead('Acme')]))(d);
  assert.deepEqual([acme().closedOn, acme().appId, acme().foundRun, d.runs[0].fresh], [undefined, 'app1', 'a', 0]);
});

test('changes: a new stated pay is noted; an estimate never replaces it or counts as a change', () => {
  const paid = (min: number, max: number, payStated = true) => lead('Acme', { salaryMin: min, salaryMax: max, payStated });
  let d = mergeRun(run('a', [paid(30, 50)]))(emptyScout());
  d = mergeRun(run('b', [paid(20, 25, false)]))(d);
  assert.deepEqual([d.leads[0].salaryMax, d.leads[0].payWas, d.runs[0].paid], [5_000_000, undefined, 0]);
  const more = run('c', [paid(35, 60)]);
  d = mergeRun(more)(mergeRun(more)(d));
  assert.deepEqual([d.leads[0].salaryMax, d.leads[0].payWas, d.runs[0].paid], [6_000_000, { min: 3_000_000, max: 5_000_000, on: '2026-12-24' }, 1]);
  d = setDaily({ at: '08:30', lastOn: '' })(d);
  assert.deepEqual(parseScout(JSON.parse(JSON.stringify(d))), d);
  assert.equal(parseScout({ daily: { at: '25:00' } })?.daily, null);
});

test('recheck: a delisted job closes, one still listed or still online does not', async () => {
  const t = (id: string, board?: string) => ({ id, role: 'SDE', url: `https://x.example.com/${id}`, board });
  const answers: Record<string, Checked> = { delisted: 'unknown', moved: 'live', web404: 'gone', webShell: 'unknown', emptyBoard: 'unknown' };
  const asked: string[] = [];
  const r = run('a', [lead('Acme')]);
  const urls = new Map([['lever:a', new Set(['https://x.example.com/listed'])], ['lever:empty', new Set<string>()]]);
  const lane = { name: '', state: 'searching' as const, found: 0, closed: 0, note: '', error: '' };
  await recheck(r, lane, [t('listed', 'lever:a'), t('delisted', 'lever:a'), t('moved', 'lever:a'), t('emptyBoard', 'lever:empty'), t('web404'), t('webShell'), t(lead('Acme').id)], urls, async (url) => {
    const id = url.split('/').pop()!;
    asked.push(id);
    return answers[id];
  }, new AbortController().signal);
  assert.deepEqual(r.closed.sort(), ['delisted', 'web404']);
  assert.deepEqual(r.open.sort(), [lead('Acme').id, 'listed', 'moved'].sort());
  assert.ok(!asked.includes('listed'));
});
