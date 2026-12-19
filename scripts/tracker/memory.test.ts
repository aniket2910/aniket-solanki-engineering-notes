import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { AiSettings } from '../../server/ai/config.ts';
import { openaiProvider } from '../../server/ai/openai.ts';
import { runTask } from '../../server/ai/run.ts';
import { memory } from '../../server/memory/memory.ts';
import { usage } from '../../server/memory/pack.ts';
import { noteRecords, trackerRecords } from '../../server/memory/records.ts';
import { cosine, memoryVectors } from '../../server/memory/vectors.ts';
import { blankApplication, blankRound, emptyTracker } from '../../src/features/tracker/model/empty.ts';
import { blankAccomplishment } from '../../src/features/tracker/model/journal.ts';
import { parseTracker } from '../../src/features/tracker/model/validate.ts';
import { asWeeklyRead, readInput, saveRead, weekOf } from '../../src/features/tracker/model/weeklyRead.ts';
import { fakeServer } from './fakes.ts';
import { test } from './harness.ts';

const settings = (patch: Partial<AiSettings> = {}): AiSettings => ({ provider: 'openai', model: 'm', anthropicKey: '', openaiKey: 'k', openaiBaseUrl: '', ollamaUrl: '', prefilter: false, prefilterModel: '', embedModel: 'embed', ...patch });
/** A stand-in embedding: letter counts, so similar texts point the same way. */
const vec = (t: string) => Array.from({ length: 26 }, (_, i) => [...t.toLowerCase()].filter((c) => c.charCodeAt(0) === 97 + i).length);
const data = () => {
  const round = { ...blankRound(), kind: 'dsa' as const, on: '2026-12-01', questions: [{ id: 'q', text: 'Top k frequent', topic: 'dsa' as const, answer: 'sorted counts', went: 'weak' as const }], feedback: 'Wanted a heap' };
  return { ...emptyTracker(), applications: [{ ...blankApplication(), company: 'Acme', role: 'SDE-2', status: 'interviewing' as const, rounds: [round] }], accomplishments: [{ ...blankAccomplishment(2026), title: 'Faster search', metric: '3.2s to 0.6s' }] };
};

test('the index holds applications, rounds with answers and feedback, journal entries and the Read notes', async () => {
  const recs = trackerRecords(data());
  assert.deepEqual(recs.map((r) => r.kind), ['application', 'round', 'journal']);
  assert.ok(recs[1].text.includes('answered sorted counts') && recs[1].text.includes('Wanted a heap'));
  const notes = await noteRecords(resolve('content'));
  assert.ok(notes.length > 300, `only ${notes.length} notes`);
  assert.ok(notes.some((n) => n.link === '/read/dsa/3sum'));
  assert.ok(notes.some((n) => n.link.startsWith('/read/react/fundamentals?q=what-is-react')));
  assert.ok(notes.some((n) => n.link === '/read/system-design/fundamentals/redis'));
});

test('the vector store finds the closest records, by kind, and forgets removed ones', async () => {
  const store = memoryVectors();
  const item = (id: string, kind: 'round' | 'note', text: string) => ({ id, kind, title: id, link: '', text, hash: 'h', vector: vec(text) });
  await store.put([item('a', 'round', 'heap heap heap'), item('b', 'note', 'heaps and priority queues'), item('c', 'note', 'zzz')]);
  assert.equal((await store.search(vec('heap'), 1))[0].id, 'a');
  assert.deepEqual((await store.search(vec('heap'), 1, ['note'])).map((h) => h.id), ['b']);
  await store.remove(['c']);
  assert.deepEqual(await store.count(), { round: 1, note: 1 });
  assert.equal(cosine([1, 0], [0, 1]), 0);
});

test('syncing embeds only what changed, and drops what was deleted', async () => {
  const ollama = await fakeServer((seen) => ({ embeddings: (seen.body.input as string[]).map(vec) }));
  try {
    const dir = await mkdtemp(join(tmpdir(), 'mem-'));
    const store = memoryVectors();
    const mem = memory(async () => settings({ ollamaUrl: ollama.url }), join(dir, 'no-content'), async () => store);
    const d = data();
    assert.deepEqual(await mem.sync(d), { embedded: 3, removed: 0, total: 3 });
    assert.equal((await mem.sync(d)).embedded, 0);
    const changed = { ...d, accomplishments: [], applications: [{ ...d.applications[0], notes: 'Recruiter is quick' }] };
    assert.deepEqual(await mem.sync(changed), { embedded: 1, removed: 1, total: 2 });
    assert.equal((await mem.recall('dsa round heap', 1))[0].kind, 'round');
  } finally {
    ollama.close();
  }
});

test('a task with recall gets the closest records packed into its prompt, and the call is counted', async () => {
  const paid = await fakeServer(() => ({ choices: [{ message: { content: JSON.stringify({ strengths: [], gaps: ['heaps'], revise: [] }) } }] }));
  try {
    const s = settings({ openaiBaseUrl: `${paid.url}/v1` });
    const provider = openaiProvider({ baseUrl: `${paid.url}/v1`, key: 'k', model: 'm', label: 'openai' });
    const recall = async () => [{ id: 'round:1', kind: 'round' as const, title: 'Orbit DSA round', link: '', text: 'Struggled with heaps again', score: 0.9 }];
    await runTask('review', { company: 'Acme', kind: 'DSA', questions: [{ text: 'Top k' }] }, s, provider, recall);
    assert.ok(JSON.stringify(paid.seen[0].body).includes('Struggled with heaps again'));
    const [last] = usage();
    assert.deepEqual([last.task, last.records], ['review', 1]);
    assert.ok(last.sent > last.recalled && last.recalled > 0);
    await runTask('review', { company: 'Acme' }, settings({ embedModel: '' }), provider, recall);
    assert.equal(usage()[0].records, 0);
  } finally {
    paid.close();
  }
});

test('the weekly read: weeks start on Monday, numbers go in, one read per week is kept', () => {
  assert.equal(weekOf('2026-12-04'), '2026-11-30');
  assert.equal(weekOf('2026-11-30'), '2026-11-30');
  const input = readInput(data().applications, '2026-11-30');
  assert.ok(input.includes('Rounds: 1') && input.includes('Acme dsa round'));
  const r = asWeeklyRead({ headline: 'Steady week', standing: 's', patterns: ['p'], next: [{ topic: 'dsa', what: 'Heaps' }, { topic: 'x', what: 'Rest' }], week: '2026-11-30', year: 2026, on: '2026-12-04', by: 't' })!;
  assert.deepEqual(r.next.map((n) => n.topic), ['dsa', 'other']);
  const d = saveRead({ ...r, headline: 'Second take' })(saveRead(r)(emptyTracker()));
  assert.deepEqual(d.reads.map((x) => x.headline), ['Second take']);
  assert.equal(parseTracker(JSON.parse(JSON.stringify(d)))!.reads[0].headline, 'Second take');
});
