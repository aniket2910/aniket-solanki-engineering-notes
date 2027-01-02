// Checks the playground simulator: nothing is lost in the count, and each fix does what the notes say.
// npm run check:playground

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fixes as notes, reading } from '../content/playground/thundering-herd.ts';
import { simulate } from '../src/features/playground/herd/simulate.ts';
import { DEFAULTS, MODEL, NO_FIXES, type Cause, type Fixes, type Settings } from '../src/features/playground/herd/types.ts';
import { explain, passed, stuck } from '../src/features/playground/herd/verdict.ts';
import { problems } from '../src/features/playground/problems.ts';

const run = (cause: Cause, fixes: Partial<Fixes> = {}, settings: Partial<Settings> = {}) => simulate(cause, { ...NO_FIXES, ...fixes }, { ...DEFAULTS, ...settings });
const causes: Cause[] = ['hot', 'mass', 'restart'];
const single: Partial<Fixes>[] = [{}, { merge: 'server' }, { merge: 'shared' }, { jitter: true }, { early: true }, { stale: true }, { cap: true }, { replica: true }];

for (const cause of causes) {
  for (const fix of single) {
    for (const settings of [{}, { rps: 8000, queryMs: 600, connections: 10 }, { rps: 500, queryMs: 40, connections: 200, servers: 1 }]) {
      const r = run(cause, fix, settings);
      const name = `${cause} ${JSON.stringify(fix)} ${JSON.stringify(settings)}`;
      assert.equal(r.hits + r.waited + r.failed + r.open, r.requests, `${name}: every request ends in one place`);
      assert.equal(r.samples.reduce((n, s) => n + s.failed, 0), r.failed, `${name}: the chart shows every failure`);
      assert.ok(r.slowest <= MODEL.timeout, `${name}: no good answer after the timeout`);
      assert.ok(r.samples.every((s) => s.running <= (settings.connections ?? DEFAULTS.connections)), `${name}: never more queries than connections`);
    }
  }
  assert.deepEqual(run(cause), run(cause), 'the same input gives the same run');
  assert.ok(!passed(run(cause)), `${cause} breaks without fixes`);
  assert.ok(passed(run(cause, { merge: 'shared' })), `${cause}: one rebuild for each item is enough`);
  const capped = run(cause, { cap: true });
  assert.ok(capped.other.failed === 0 && capped.failed > 0, `${cause}: the limit protects the others, not the page`);
}

// Merging in each server costs one query for each server; a shared lock costs one in total.
assert.equal(run('hot', { merge: 'server' }).rebuilds, DEFAULTS.servers * 2);
assert.equal(run('hot', { merge: 'shared' }).rebuilds, 2);

// Every fix helps with its own cause, and not with the others.
assert.ok(passed(run('mass', { jitter: true })) && !passed(run('hot', { jitter: true })) && !passed(run('restart', { jitter: true })));
assert.ok(passed(run('restart', { replica: true })) && !passed(run('hot', { replica: true })) && !passed(run('mass', { replica: true })));
for (const fix of [{ early: true }, { stale: true }]) {
  assert.ok(passed(run('hot', fix)) && run('hot', fix).waited === 0, 'nobody waits for a background refresh');
  assert.ok(!passed(run('restart', fix)), 'an empty cache has nothing to refresh or serve');
}
assert.ok(run('hot', { stale: true }).stale > 0 && run('hot', { early: true }).stale === 0);

// The explanation of a run that never recovers.
const restart = run('restart', { jitter: true });
assert.ok(stuck(restart, DEFAULTS) && explain('restart', { ...NO_FIXES, jitter: true }, DEFAULTS, restart).some((t) => t.includes('metastable')));

assert.deepEqual(notes.map((n) => n.id).sort(), Object.keys(NO_FIXES).sort(), 'every fix has its notes');
const page = readFileSync('src/pages/system-design/PlaygroundProblemPage.tsx', 'utf8');
for (const p of problems) assert.ok(page.includes(`'${p.slug}'`), `${p.slug} has a page`);
assert.equal(reading.length, 3);
console.log('✔ playground: the simulator adds up, and each fix does what the notes say');
