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

if (url) {
  test('Postgres: app state keeps one document per key and refuses an old revision', async () => {
    const before = process.env.DATABASE_URL;
    process.env.DATABASE_URL = url;
    try {
      const { pgState } = await import('../../server/state.ts');
      const store = await pgState();
      const key = `test-${Date.now()}`;
      assert.deepEqual(await store.read(key), { data: null, rev: 0 });
      assert.equal(await store.write(key, { n: 1 }, 0), true);
      assert.equal(await store.write(key, { n: 2 }, 0), false);
      assert.equal(await store.write(key, { n: 2 }, 1), true);
      assert.deepEqual(await store.read(key), { data: { n: 2 }, rev: 2 });
    } finally {
      if (before === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = before;
    }
  });
}
