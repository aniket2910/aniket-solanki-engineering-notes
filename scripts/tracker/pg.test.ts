// Runs only when TRACKER_TEST_DATABASE_URL points at a Postgres you are happy to overwrite (for example
// a throwaway database). It replaces the tracker document there, so never point it at your real one.

import assert from 'node:assert/strict';
import { emptyTracker } from '../../src/features/tracker/model/empty.ts';
import { test } from './harness.ts';

const url = process.env.TRACKER_TEST_DATABASE_URL;

if (url) {
  test('Postgres: saves, and refuses a write based on an old revision', async () => {
    const { pgRepo } = await import('../../server/pgRepo.ts');
    const repo = await pgRepo(url);
    const start = await repo.read();
    const next = { ...emptyTracker(), onboarded: true, rev: start.rev + 1 };
    assert.equal(await repo.write(next, start.rev), true);
    assert.equal((await repo.read()).rev, start.rev + 1);
    assert.equal(await repo.write({ ...next, rev: start.rev + 2 }, start.rev), false);
  });
}
