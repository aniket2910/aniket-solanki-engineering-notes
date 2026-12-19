import assert from 'node:assert/strict';
import type { AiSettings } from '../../server/ai/config.ts';
import { openaiProvider } from '../../server/ai/openai.ts';
import { runTask } from '../../server/ai/run.ts';
import type { Prep } from '../../src/features/tracker/model/aiTypes.ts';
import { stepsFor } from '../../src/features/tracker/model/assistantSteps.ts';
import { asPlan } from '../../src/features/tracker/model/assistantParse.ts';
import { asDebriefTurn, draftOf, mergeDraft, missingOf, roundFrom } from '../../src/features/tracker/model/debriefChat.ts';
import { blankApplication, blankRound, emptyTracker } from '../../src/features/tracker/model/empty.ts';
import { duration, kindOf, nextRound, practise, reviewInput, toDebrief } from '../../src/features/tracker/model/roundPlan.ts';
import type { Application, Round } from '../../src/features/tracker/model/types.ts';
import { parseTracker } from '../../src/features/tracker/model/validate.ts';
import { fakeServer } from './fakes.ts';
import { test } from './harness.ts';

const prep: Prep = {
  on: '2026-11-01',
  by: 'test',
  process: '',
  tips: [],
  sources: [],
  rounds: [
    { name: 'Recruiter call', covers: '', topic: 'behavioural', questions: [] },
    { name: 'DSA round', covers: '', topic: 'dsa', questions: [] },
    { name: 'Machine coding', covers: '', topic: 'react', questions: [] },
  ],
};
const round = (patch: Partial<Round> = {}): Round => ({ ...blankRound(), ...patch });
const acme = (rounds: Round[] = []): Application => ({ ...blankApplication(), company: 'Acme', role: 'SDE-2', status: 'interviewing', prep, rounds });

test('the debrief asks only for what is missing, in a coach\'s order', () => {
  const d = draftOf(round({ kind: 'dsa', on: '2026-12-01' }));
  assert.equal(missingOf(d)[0], 'how long it ran (and how long it was planned for)');
  const full = { ...d, minutes: 60, questions: [{ text: 'Two sum', topic: 'dsa' as const, answer: 'hash map', went: 'strong' as const }], feedback: 'good', went: 'ok' as const };
  assert.deepEqual(missingOf(full), []);
  assert.ok(missingOf({ ...full, questions: [{ ...full.questions[0], answer: '' }] }).includes('what was answered to each question'));
});

test('a debrief turn is cleaned, and merging never loses what was said before', () => {
  const t = asDebriefTurn({ ask: 'What did you answer?', done: false, draft: { kind: 'unknown', on: 'friday', minutes: 70, plannedMinutes: 60, questions: [{ text: 'LRU cache', topic: 'dsa', answer: '', went: 'unknown' }, { text: '' }], outcome: 'pending', feedback: '', reflection: '' } })!;
  assert.equal(t.draft.kind, undefined);
  assert.equal(t.draft.on, undefined);
  assert.equal(t.draft.questions.length, 1);
  const old = { ...t.draft, questions: [{ text: 'LRU cache', topic: 'dsa' as const, answer: 'map + list', went: 'ok' as const }], feedback: 'Strong on basics' };
  const next = mergeDraft(old, { ...t.draft, questions: [{ text: 'lru cache', topic: 'dsa', answer: '' }, { text: 'Design a feed', topic: 'system-design', answer: 'fan-out' }] });
  assert.equal(next.questions.length, 2);
  assert.equal(next.questions[0].answer, 'map + list');
  assert.equal(next.questions[0].went, 'ok');
  assert.equal(next.feedback, 'Strong on basics');
  assert.equal(next.minutes, 70);
});

test('a saved debrief keeps question ids, answers and timing, and survives import', () => {
  const base = round({ kind: 'dsa', on: '2026-12-01', questions: [{ id: 'q1', text: 'Two sum', topic: 'dsa' }] });
  const r = roundFrom(base, { ...draftOf(base), minutes: 55, plannedMinutes: 45, questions: [{ text: 'Two sum', topic: 'dsa', answer: 'hash map', went: 'strong' }, { text: 'Top k', topic: 'dsa', answer: '' }] });
  assert.equal(r.questions[0].id, 'q1');
  assert.equal(r.questions[0].answer, 'hash map');
  assert.equal(r.questions[1].answer, undefined);
  assert.equal(roundFrom({ ...base, title: 'Machine coding', kind: 'frontend' }, draftOf(base)).title, '');
  assert.equal(roundFrom({ ...base, title: 'Round 2' }, draftOf(base)).title, 'Round 2');
  assert.equal(duration(r.minutes, r.plannedMinutes), '55 min, 10 over the planned 45');
  const back = parseTracker(JSON.parse(JSON.stringify({ ...emptyTracker(), applications: [acme([r])] })));
  const kept = back?.applications[0].rounds[0];
  assert.ok(kept && kept.minutes === 55 && kept.plannedMinutes === 45 && kept.questions[0].answer === 'hash map');
});

test('the next round comes from the expected process, and Debrief picks the right round', () => {
  assert.equal(kindOf(prep.rounds[0]), 'screen');
  assert.equal(kindOf(prep.rounds[2]), 'frontend');
  const one = acme([round({ kind: 'screen', on: '2026-11-20', feedback: 'moving on' })]);
  assert.deepEqual([nextRound(one, '2026-12-04')?.kind, nextRound(one, '2026-12-04')?.title], ['dsa', 'DSA round']);
  assert.equal(toDebrief(one, '2026-12-04').how, 'next');
  const bare = acme([round({ kind: 'screen', on: '2026-11-20' })]);
  assert.equal(toDebrief(bare, '2026-12-04').how, 'logged');
  assert.equal(toDebrief({ ...one, prep: undefined }, '2026-12-04').how, 'new');
  assert.equal(nextRound(acme([round(), round(), round()])), undefined);
});

test('"I moved to the next round" logs the next round from the process', () => {
  const d = { ...emptyTracker(), applications: [acme([round({ kind: 'screen', on: '2026-11-20' })])] };
  const steps = stepsFor(asPlan({ inScope: true, reply: 'ok', actions: [{ type: 'log_round', company: 'Acme', roundOn: '2026-12-10' }] })!, d, []);
  const after = steps[0].edit!(d).applications[0].rounds;
  assert.deepEqual([after[1].kind, after[1].title, after[1].on], ['dsa', 'DSA round', '2026-12-10']);
});

test('reviews see answers and timing, and their "revise" items roll up by topic', () => {
  const r = round({ kind: 'dsa', on: '2026-12-01', minutes: 50, questions: [{ id: 'q', text: 'Two sum', topic: 'dsa', answer: 'brute force' }] });
  const input = reviewInput(acme([r]), r);
  assert.equal(input.duration, '50 min');
  assert.equal(input.questions[0].answer, 'brute force');
  const review = { on: '2026-12-01', by: 't', strengths: [], gaps: [], revise: [{ topic: 'dsa' as const, what: 'Hash maps' }, { topic: 'react' as const, what: 'Hooks' }] };
  const later = { ...review, revise: [{ topic: 'dsa' as const, what: 'Heaps' }] };
  const p = practise([acme([{ ...r, review }, { ...r, id: 'b', on: '2026-12-03', review: later }])]);
  assert.deepEqual(p.map((x) => [x.topic, x.items.length]), [['dsa', 2], ['react', 1]]);
  assert.equal(p[0].items[0].what, 'Heaps');
});

test('the debrief task sends the draft and what is missing, and returns the next question', async () => {
  const turn = { ask: 'How long did it run?', done: false, draft: { kind: 'dsa', on: '2026-12-03', minutes: null, plannedMinutes: null, questions: [{ text: 'Two sum', topic: 'dsa', answer: 'hash map', went: 'unknown' }], went: 'unknown', outcome: 'pending', feedback: '', reflection: '' } };
  const paid = await fakeServer(() => ({ choices: [{ message: { content: JSON.stringify(turn) } }] }));
  try {
    const settings: AiSettings = { provider: 'openai', model: 'm', anthropicKey: '', openaiKey: 'k', openaiBaseUrl: `${paid.url}/v1`, ollamaUrl: '', prefilter: false, prefilterModel: '', embedModel: '' };
    const provider = openaiProvider({ baseUrl: `${paid.url}/v1`, key: 'k', model: 'm', label: 'openai' });
    const out = await runTask('debrief-chat', { text: 'It was a DSA round yesterday, two sum, I used a hash map', today: '2026-12-04', company: 'Acme', draft: draftOf(round()) }, settings, provider);
    const sent = JSON.stringify(paid.seen[0].body);
    assert.ok(sent.includes('Still missing') && sent.includes('Acme'));
    const r = out.result as ReturnType<typeof asDebriefTurn>;
    assert.equal(r?.ask, 'How long did it run?');
    assert.equal(r?.draft.questions[0].answer, 'hash map');
  } finally {
    paid.close();
  }
});
