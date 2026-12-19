import assert from 'node:assert/strict';
import { readFile, rm } from 'node:fs/promises';
import { anthropicProvider } from '../../server/ai/anthropic.ts';
import { claudeCodeProvider } from '../../server/ai/claudeCode.ts';
import type { AiSettings } from '../../server/ai/config.ts';
import { openaiProvider } from '../../server/ai/openai.ts';
import { isCloud, scrub } from '../../server/ai/prefilter.ts';
import { runTask } from '../../server/ai/run.ts';
import { asPrep } from '../../src/features/tracker/model/aiParse.ts';
import { fakeClaude, fakeServer, message } from './fakes.ts';
import { test } from './harness.ts';

const settings = (patch: Partial<AiSettings> = {}): AiSettings => ({
  provider: 'openai',
  model: 'm',
  anthropicKey: '',
  openaiKey: 'k',
  openaiBaseUrl: 'https://api.example.com/v1',
  ollamaUrl: 'http://localhost:11434',
  prefilter: true,
  prefilterModel: '',
  embedModel: '',
  ...patch,
});

test('the pre-filter strips emails, phones and pay before a cloud model, not before a local one', () => {
  assert.equal(scrub('Mail riya@acme.io or call +91 98765 43210, offer 32 LPA'), 'Mail [email] or call [phone], offer [amount]');
  assert.ok(isCloud(settings()));
  assert.ok(!isCloud(settings({ openaiBaseUrl: 'http://localhost:1234/v1' })));
  assert.ok(!isCloud(settings({ provider: 'ollama' })));
});

test('quick add through an OpenAI-compatible server: scrubbed text in, a clean draft out', async () => {
  const srv = await fakeServer(() => ({ choices: [{ message: { content: JSON.stringify({ company: 'Acme', role: 'SDE-2', source: 'referral', appliedOn: 'yesterday', jdUrl: 'javascript:alert(1)', location: 'Pune', workMode: 'unknown', salaryMax: null, notes: '' }) } }] }));
  try {
    const s = settings({ openaiBaseUrl: `${srv.url}/v1`.replace('127.0.0.1', 'api.test') });
    const provider = openaiProvider({ baseUrl: `${srv.url}/v1`, key: 'k', model: 'm', label: 'openai' });
    const out = await runTask('quick-add', { text: 'Applied to Acme via Riya, riya@acme.io', today: '2026-12-04' }, s, provider);
    assert.deepEqual(out.result, { company: 'Acme', role: 'SDE-2', source: 'referral', appliedOn: undefined, jdUrl: '', location: 'Pune', workMode: undefined, salaryMax: undefined, notes: '' });
    const sent = srv.seen[0];
    assert.equal(sent.headers.authorization, 'Bearer k');
    assert.ok(!JSON.stringify(sent.body).includes('riya@acme.io'));
    assert.deepEqual(sent.body.response_format, { type: 'json_object' });
  } finally {
    srv.close();
  }
});

test('Anthropic: web research resumes a paused turn and keeps the cited pages as sources', async () => {
  const cite = { type: 'web_search_result_location', url: 'https://news.example.com/acme', title: 'Acme raises', cited_text: 'x', encrypted_index: 'e' };
  const search = { type: 'web_search_tool_result', tool_use_id: 'srv_1', content: [{ type: 'web_search_result', url: 'https://acme.example.com', title: 'Acme', encrypted_content: 'e', page_age: null }] };
  const answer = JSON.stringify({ summary: 'Payments', culture: '', salary: '', locations: ['Pune'], size: '', news: [], facts: { salaryMin: null, salaryMax: 4000000, location: 'Pune', workMode: 'hybrid', size: 'unknown', stack: ['React'] }, fitNote: 'Good', sources: [] });
  const srv = await fakeServer((_s, n) =>
    n === 1 ? message([{ type: 'server_tool_use', id: 'srv_1', name: 'web_search', input: { query: 'acme' } }, search], 'pause_turn') : message([{ type: 'text', text: answer, citations: [cite] }], 'end_turn'),
  );
  const before = process.env.ANTHROPIC_BASE_URL;
  process.env.ANTHROPIC_BASE_URL = srv.url;
  try {
    const out = await runTask('research', { company: 'Acme', currency: 'INR' }, settings({ provider: 'anthropic' }), anthropicProvider('test-key'));
    const r = out.result as { facts: { salaryMax?: number; workMode?: string; size?: string }; sources: { url: string }[] };
    assert.equal(r.facts.salaryMax, 4000000);
    assert.equal(r.facts.size, undefined);
    assert.deepEqual(r.sources.map((s) => s.url), ['https://news.example.com/acme', 'https://acme.example.com']);
    assert.equal(srv.seen.length, 2);
    const second = srv.seen[1].body as { messages: { role: string }[]; tools: { type: string }[]; fallbacks: string };
    assert.deepEqual(second.messages.map((m) => m.role), ['user', 'assistant']);
    assert.equal(second.tools[0].type, 'web_search_20260209');
    assert.equal(second.fallbacks, 'default');
    const h = srv.seen[0].headers;
    assert.ok(h['x-api-key'] === 'test-key' || h.authorization === 'Bearer test-key');
  } finally {
    if (before === undefined) delete process.env.ANTHROPIC_BASE_URL;
    else process.env.ANTHROPIC_BASE_URL = before;
    srv.close();
  }
});

test('Claude Code runs headless with only the web tools, outside the repo, without an API key', async () => {
  const fake = await fakeClaude({ type: 'result', is_error: false, result: '', structured_output: { process: 'Three rounds', rounds: [], tips: [], sources: [] } });
  const path = process.env.PATH;
  const key = process.env.ANTHROPIC_API_KEY;
  process.env.PATH = `${fake.dir}:${path}`;
  process.env.ANTHROPIC_API_KEY = 'should-not-leak';
  try {
    const out = await runTask('prep', { company: 'Acme' }, settings({ provider: 'claude-code' }), claudeCodeProvider(''));
    assert.equal((out.result as { process: string }).process, 'Three rounds');
    const call = JSON.parse(await readFile(fake.log, 'utf8')) as { args: string[]; input: string; hasKey: boolean; cwd: string };
    assert.deepEqual(call.args.slice(call.args.indexOf('--tools')), ['--tools', 'WebSearch', 'WebFetch']);
    assert.ok(call.args.includes('--strict-mcp-config') && call.args.includes('--json-schema'));
    assert.equal(call.hasKey, false);
    assert.ok(call.input.includes('Company: Acme'));
    assert.ok(!call.cwd.includes('engineering-notes'));
  } finally {
    process.env.PATH = path;
    if (key === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = key;
    await rm(fake.dir, { recursive: true, force: true });
  }
});

test('AI results are cleaned: made-up links dropped, unknown topics tidied', () => {
  const p = asPrep({ on: '2026-12-04', by: 'x', process: 'p', rounds: [{ name: 'DSA', covers: '', topic: 'graphs', questions: [{ text: 'Two sum', url: 'not a link' }] }], tips: [], sources: [{ title: '', url: 'https://a.example/x' }, { url: 'ftp://b' }] });
  assert.equal(p?.rounds[0].topic, 'other');
  assert.equal(p?.rounds[0].questions[0].url, undefined);
  assert.deepEqual(p?.sources, [{ title: 'a.example', url: 'https://a.example/x' }]);
});

test('a quick-add draft fills a blank application; research only fills empty facts', async () => {
  const { blankApplication } = await import('../../src/features/tracker/model/empty.ts');
  const { factsFromResearch, fillable, fromDraft } = await import('../../src/features/tracker/model/aiEdits.ts');
  const { asResearch } = await import('../../src/features/tracker/model/aiParse.ts');
  const base = blankApplication();
  const a = fromDraft(base, { company: 'Acme', role: '', source: 'referral', jdUrl: '', location: 'Pune', workMode: 'hybrid', notes: 'Via a friend' });
  assert.deepEqual([a.company, a.role, a.source, a.appliedOn, a.facts.location, a.notes], ['Acme', '', 'referral', base.appliedOn, 'Pune', 'Via a friend']);
  const r = asResearch({ facts: { salaryMax: 5000000, location: 'Bengaluru', size: 'scaleup', stack: ['Go'] } })!;
  const facts = factsFromResearch(a, r);
  assert.deepEqual([facts.location, facts.salaryMax, facts.size, facts.stack], ['Pune', 5000000, 'scaleup', ['Go']]);
  assert.equal(fillable(a, r), 3);
});
