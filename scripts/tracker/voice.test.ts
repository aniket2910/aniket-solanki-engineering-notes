import assert from 'node:assert/strict';
import type { AiSettings } from '../../server/ai/config.ts';
import { openaiProvider } from '../../server/ai/openai.ts';
import { runTask } from '../../server/ai/run.ts';
import { fromDebrief } from '../../src/features/tracker/model/aiEdits.ts';
import { blankRound } from '../../src/features/tracker/model/empty.ts';
import { joinSpoken } from '../../src/features/voice/joinSpoken.ts';
import { fakeServer } from './fakes.ts';
import { test } from './harness.ts';

const settings: AiSettings = { provider: 'openai', model: 'm', anthropicKey: '', openaiKey: 'k', openaiBaseUrl: 'https://api.example.com/v1', ollamaUrl: 'http://localhost:11434', prefilter: true, prefilterModel: '', embedModel: '' };

test('dictated phrases join what is already written with one space', () => {
  assert.equal(joinSpoken('', 'Applied to Acme'), 'Applied to Acme');
  assert.equal(joinSpoken('Applied to Acme  ', 'via a referral'), 'Applied to Acme via a referral');
});

test('a spoken debrief becomes a clean round draft, with the transcript scrubbed first', async () => {
  const answer = {
    questions: [
      { text: 'Design a rate limiter', topic: 'system-design', went: 'ok' },
      { text: 'Reverse a linked list', topic: 'trees', went: 'unknown' },
      { text: '', topic: 'dsa', went: 'strong' },
    ],
    went: 'ok',
    outcome: 'maybe',
    feedback: '',
    reflection: 'I should talk about the trade-offs earlier.',
  };
  const srv = await fakeServer(() => ({ choices: [{ message: { content: JSON.stringify(answer) } }] }));
  try {
    const provider = openaiProvider({ baseUrl: `${srv.url}/v1`, key: 'k', model: 'm', label: 'openai' });
    const out = await runTask('debrief', { transcript: 'They asked a rate limiter. Call me on +91 98765 43210', kind: 'System design' }, settings, provider);
    assert.deepEqual(out.result, {
      questions: [
        { text: 'Design a rate limiter', topic: 'system-design', went: 'ok' },
        { text: 'Reverse a linked list', topic: 'other', went: undefined },
      ],
      went: 'ok',
      outcome: 'pending',
      feedback: '',
      reflection: 'I should talk about the trade-offs earlier.',
    });
    const sent = JSON.stringify(srv.seen[0].body);
    assert.ok(sent.includes('rate limiter') && !sent.includes('98765'));
  } finally {
    srv.close();
  }
});

test('a debrief adds to the round without overwriting what you wrote', () => {
  const mine = { ...blankRound(), went: 'weak' as const, reflection: 'Revise heaps.', questions: [{ id: 'q1', text: 'Design a rate limiter', topic: 'system-design' as const }] };
  const r = fromDebrief(mine, {
    questions: [
      { text: 'design a rate limiter ', topic: 'system-design', went: 'ok' },
      { text: 'Tell me about a conflict', topic: 'behavioural' },
    ],
    went: 'strong',
    outcome: 'passed',
    feedback: 'Good communication.',
    reflection: 'Talk trade-offs earlier.',
  });
  assert.deepEqual(r.questions.map((q) => q.text), ['Design a rate limiter', 'Tell me about a conflict']);
  assert.ok(r.questions[1].id && r.questions[1].id !== 'q1');
  assert.equal(r.went, 'weak');
  assert.equal(r.outcome, 'passed');
  assert.equal(r.feedback, 'Good communication.');
  assert.equal(r.reflection, 'Revise heaps.\n\nTalk trade-offs earlier.');
});
