import assert from 'node:assert/strict';
import type { AiSettings } from '../../server/ai/config.ts';
import { openaiProvider } from '../../server/ai/openai.ts';
import { runTask } from '../../server/ai/run.ts';
import { contextFor, findApp } from '../../src/features/tracker/model/assistantContext.ts';
import { asPlan } from '../../src/features/tracker/model/assistantParse.ts';
import { stepsFor } from '../../src/features/tracker/model/assistantSteps.ts';
import { OUT_OF_SCOPE } from '../../src/features/tracker/model/assistantTypes.ts';
import { blankApplication, blankTarget, currentYear, emptyTracker } from '../../src/features/tracker/model/empty.ts';
import type { TrackerData } from '../../src/features/tracker/model/types.ts';
import { fakeServer } from './fakes.ts';
import { test } from './harness.ts';

const app = (company: string, role: string, patch = {}) => ({ ...blankApplication(), company, role, ...patch });
const data = (): TrackerData => ({
  ...emptyTracker(),
  targets: [{ ...blankTarget(), title: 'SDE-2 Frontend' }],
  applications: [app('Northwind Labs', 'Senior Frontend Engineer', { status: 'interviewing' }), app('Northwind Labs', 'Platform Engineer'), app('Orbit Health', 'UI Engineer', { status: 'screening' })],
});
const plan = (actions: unknown[]) => asPlan({ inScope: true, reply: 'ok', actions })!;

test('the assistant sees one numbered line per application, open ones first', () => {
  const d = data();
  d.applications.push(app('Old Co', 'SDE-1', { status: 'withdrawn', updatedAt: '2099-01-01T00:00:00.000Z' }));
  const ctx = contextFor(d, currentYear());
  const lines = ctx.apps.split('\n');
  assert.equal(lines.length, 4);
  assert.ok(lines[3].startsWith('#4 Old Co'));
  assert.equal(ctx.targets, 'SDE-2 Frontend');
});

test('matching an application: by #n, by name, by role, or asking which', () => {
  const d = data();
  const ctx = contextFor(d, currentYear());
  const first = findApp(d, ctx.refs, '#1');
  assert.ok('app' in first);
  assert.ok('app' in findApp(d, ctx.refs, 'orbit') && (findApp(d, ctx.refs, 'orbit') as { app: { company: string } }).app.company === 'Orbit Health');
  const platform = findApp(d, ctx.refs, 'Northwind Labs, the platform role');
  assert.ok('app' in platform && platform.app.role === 'Platform Engineer');
  const both = findApp(d, ctx.refs, 'Northwind');
  assert.ok('candidates' in both && both.candidates.length === 2, 'two open Northwind roles: ask which');
  assert.ok('none' in findApp(d, ctx.refs, 'Initech'));
  assert.ok('none' in findApp(d, ctx.refs, '#99'));
});

test('actions become previewed steps; nothing changes until a step runs', () => {
  const d = data();
  const ctx = contextFor(d, currentYear());
  const steps = stepsFor(
    plan([
      { type: 'create_application', company: 'Acme', role: 'SDE-2', source: 'referral', appliedOn: '2026-12-03', status: '' },
      { type: 'move_application', match: 'Orbit', status: 'interviewing' },
      { type: 'set_target', targetTitle: 'SDE-2 Frontend', salaryMin: 4000000, locations: ['Bengaluru'], workModes: ['remote', 'spaceship'] },
      { type: 'add_note', match: 'Initech', note: 'Call back' },
      { type: 'teleport', match: '#1' },
    ]),
    d,
    ctx.refs,
  );
  assert.equal(steps.length, 4, 'unknown action types are dropped');
  assert.match(steps[0].label, /^Add Acme · SDE-2 as Applied$/);
  assert.match(steps[1].label, /Orbit Health .*Screening → Interviewing/);
  assert.ok(steps[3].problem && !steps[3].edit);
  assert.equal(d.applications.length, 3);
  let next = d;
  for (const s of steps) if (s.edit) next = s.edit(next);
  assert.equal(next.applications.length, 4);
  assert.equal(next.applications.find((a) => a.company === 'Orbit Health')?.status, 'interviewing');
  const acme = next.applications.find((a) => a.company === 'Acme')!;
  assert.equal(acme.source, 'referral');
  assert.equal(acme.targetId, d.targets[0].id, 'the only target this year is picked');
  assert.equal(next.targets.length, 1, 'the same title updates the target');
  assert.deepEqual(next.targets[0].workModes, ['remote']);
  assert.equal(next.targets[0].salaryMin, 4000000);
});

test('an off-topic message is refused by the local model before any paid call', async () => {
  const local = await fakeServer((seen) => {
    const system = String((seen.body.messages as { content: string }[])[0].content);
    const answer = system.includes('job-search tracker') ? { inScope: false } : { text: 'x' };
    return { choices: [{ message: { content: JSON.stringify(answer) } }] };
  });
  const paid = await fakeServer(() => ({ choices: [{ message: { content: '{}' } }] }));
  try {
    const settings: AiSettings = { provider: 'openai', model: 'm', anthropicKey: '', openaiKey: 'k', openaiBaseUrl: `${paid.url}/v1`, ollamaUrl: local.url, prefilter: true, prefilterModel: 'small', embedModel: '' };
    const provider = openaiProvider({ baseUrl: `${paid.url}/v1`, key: 'k', model: 'm', label: 'openai' });
    const out = await runTask('assistant', { text: 'Write me a poem about cats', today: '2026-12-04' }, { ...settings, openaiBaseUrl: 'https://api.example.com/v1' }, provider);
    assert.deepEqual(out.result, { inScope: false, reply: OUT_OF_SCOPE, actions: [] });
    assert.equal(paid.seen.length, 0);
  } finally {
    local.close();
    paid.close();
  }
});

test('the model can also say out of scope, and its actions are then ignored', () => {
  const p = asPlan({ inScope: false, reply: '', actions: [{ type: 'create_application', company: 'X' }] });
  assert.deepEqual(p, { inScope: false, reply: OUT_OF_SCOPE, actions: [] });
});

test('a later step can point at an application an earlier step adds', () => {
  const d = data();
  const steps = stepsFor(plan([{ type: 'create_application', company: 'Ridgeway Labs', role: 'SDE-2' }, { type: 'add_note', match: 'Ridgeway Labs', note: 'Referred by a teammate.' }]), d, contextFor(d, currentYear()).refs);
  assert.ok(steps.every((s) => s.edit));
  const next = steps.reduce((acc, s) => s.edit!(acc), d);
  const ridgeway = next.applications.find((a) => a.company === 'Ridgeway Labs')!;
  assert.ok(ridgeway.events.some((e) => e.text === 'Referred by a teammate.'));
});
