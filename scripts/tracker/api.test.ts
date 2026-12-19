import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { trackerHandler } from '../../server/api.ts';
import { fileRepo } from '../../server/repo.ts';
import { emptyTracker } from '../../src/features/tracker/model/empty.ts';
import { test } from './harness.ts';

test('the file API saves, and refuses a stale write', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'tracker-'));
  const handler = trackerHandler(fileRepo(dir));
  const server = createServer((req, res) => handler(req, res, () => res.writeHead(404).end()));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address() as { port: number };
  const url = `http://localhost:${port}/api/tracker`;
  const put = (baseRev: number, data: unknown) => fetch(url, { method: 'PUT', body: JSON.stringify({ baseRev, data }) });
  try {
    const first = (await (await fetch(url)).json()) as { data: { rev: number } };
    assert.equal(first.data.rev, 0);
    const ok = await put(0, { ...emptyTracker(), onboarded: true });
    assert.equal(ok.status, 200);
    assert.equal(((await ok.json()) as { data: { rev: number } }).data.rev, 1);
    assert.equal((await put(0, emptyTracker())).status, 409);
    assert.equal((await put(1, { nope: true })).status, 400);
  } finally {
    server.close();
    await rm(dir, { recursive: true, force: true });
  }
});
