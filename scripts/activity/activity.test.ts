import assert from 'node:assert/strict';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { activityHandler, type Readers } from '../../server/activity/api.ts';
import { readSubmissions } from '../../server/activity/codeforces.ts';
import { SiteError } from '../../server/activity/get.ts';
import { readCalendar } from '../../server/activity/github.ts';
import { countText, mergeDays } from '../../src/features/activity/model/merge.ts';
import { readUser } from '../../src/features/activity/model/sites.ts';
import { addFetched, connect, disconnect, emptyActivity, parseActivity, syncFailed } from '../../src/features/activity/model/state.ts';
import type { Fetched, Item } from '../../src/features/activity/model/types.ts';
import { test } from '../tracker/harness.ts';

const item = (id: string, on: string): Item => ({ id, site: 'leetcode', on, kind: 'problem', title: id, url: 'https://example.com' });
const got = (days: Record<string, number>, items: Item[] = []): Fetched => ({ days, items, stats: { rating: 1 } });

test('a GitHub calendar page gives a count for each day', () => {
  const html = `<td data-ix="1" data-date="2026-01-02" id="c-1" class="x"></td><td id="c-2" data-date="2026-01-03"></td><td id="c-3" data-date="2026-01-04"></td>
    <tool-tip id="t1" for="c-1" class="y">1,204 contributions on January 2nd.</tool-tip><tool-tip for="c-2">No contributions on January 3rd.</tool-tip>`;
  assert.deepEqual(readCalendar(html), { '2026-01-02': 1204, '2026-01-03': 0 });
});

test('Codeforces submissions count every try, and each solved problem once', () => {
  const s = (at: string, verdict: string, index = 'A') => ({ creationTimeSeconds: Date.parse(at) / 1000, verdict, problem: { contestId: 7, index, name: `P${index}`, rating: 900, tags: ['dp', '*special'] } });
  const r = readSubmissions([s('2026-02-02T10:00:00Z', 'OK'), s('2026-02-01T10:00:00Z', 'WRONG_ANSWER'), s('2026-02-01T11:00:00Z', 'OK'), s('2026-02-01T12:00:00Z', 'OK', 'B')]);
  assert.deepEqual(r.days, { '2026-02-01': 3, '2026-02-02': 1 });
  assert.deepEqual(r.items.map((i) => [i.title, i.on]), [['PA', '2026-02-01'], ['PB', '2026-02-01']]);
  assert.deepEqual(r.topics, [{ name: 'dp', count: 2 }]);
});

test('each sync adds to what is saved, and removing an account forgets its data', () => {
  let s = connect('leetcode', 'asha')(emptyActivity());
  s = addFetched('leetcode', 'asha', got({ '2026-01-01': 2 }, [item('old', '2026-01-01')]), 'T1')(s);
  s = addFetched('leetcode', 'asha', got({ '2026-01-01': 3, '2026-02-01': 1 }, [item('new', '2026-02-01')]), 'T2')(syncFailed('leetcode', 'Busy')(s));
  assert.deepEqual([s.days.leetcode, s.items.map((i) => i.id), s.accounts], [{ '2026-01-01': 3, '2026-02-01': 1 }, ['new', 'old'], [{ site: 'leetcode', user: 'asha', syncedAt: 'T2', problem: undefined }]]);
  assert.deepEqual(parseActivity(JSON.parse(JSON.stringify(s)))?.items.length, 2);
  assert.equal(addFetched('leetcode', 'someone-else', got({ '2026-03-01': 9 }), 'T3')(s), s, 'a late answer for another account is dropped');
  assert.deepEqual(disconnect('leetcode')(s), emptyActivity());
  assert.equal(parseActivity({ version: 9 }), null);
});

test('days from every place merge into one, and future or broken days are left out', () => {
  const days = mergeDays({ '2026-01-01': { solve: 1, read: 2, run: 5 } }, { github: { '2026-01-01': 3, '2030-01-01': 4, bad: 1 }, leetcode: { '2026-01-02': 1 } }, '2026-06-01');
  assert.deepEqual(days, { '2026-01-01': { counts: { app: 3, github: 3 }, units: 6 }, '2026-01-02': { counts: { leetcode: 1 }, units: 1 } });
  assert.deepEqual([countText('github', 1), countText('leetcode', 3), countText('app', 2)], ['1 GitHub contribution', '3 LeetCode submissions', '2 done in this app']);
});

test('usernames can be typed, given with an @, or pasted as a link', () => {
  assert.deepEqual([readUser('github', ' @asha-rao '), readUser('github', 'https://github.com/asha-rao?tab=x'), readUser('leetcode', 'https://leetcode.com/u/asha_1/'), readUser('codeforces', 'codeforces.com/profile/asha.r')], ['asha-rao', 'asha-rao', 'asha_1', 'asha.r']);
});

test('the activity API checks who asks and what for, and passes on clear errors', async () => {
  const seen: unknown[] = [];
  const reader = async (user: string, since?: number) => (seen.push([user, since]), user === 'nobody' ? Promise.reject(new SiteError('No such user')) : got({}));
  const handle = activityHandler({ github: reader, leetcode: reader, gitlab: reader, codeforces: reader } as Readers);
  const call = async (body: unknown, headers: Record<string, string> = {}) => {
    const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), { url: '/api/activity', method: 'POST', headers: { host: 'localhost:5180', ...headers } });
    const res = { statusCode: 0, text: '', setHeader() {}, end(t: string) { this.text = t; } };
    await handle(req as unknown as IncomingMessage, res as unknown as ServerResponse, () => undefined);
    return [res.statusCode, (JSON.parse(res.text) as { error?: string }).error];
  };
  assert.deepEqual(await call({ site: 'github', user: 'asha', since: 2026 }), [200, undefined]);
  assert.deepEqual(await call({ site: 'github', user: '../admin' }), [400, 'That does not look like a GitHub username.']);
  assert.deepEqual(await call({ site: 'other', user: 'asha' }), [400, 'Unknown site']);
  assert.deepEqual(await call({ site: 'github', user: 'nobody', since: 'x' }), [502, 'No such user']);
  assert.deepEqual(await call({ site: 'github', user: 'asha' }, { origin: 'https://evil.example' }), [403, 'Local only']);
  assert.deepEqual(seen, [['asha', 2026], ['nobody', undefined]]);
});
