import assert from 'node:assert/strict';
import { createServer, request, type IncomingMessage, type ServerResponse } from 'node:http';
import { trackerHandler } from '../../server/api.ts';
import type { TrackerRepo } from '../../server/repo.ts';
import { stateHandler, type StateStore } from '../../server/state.ts';
import { emptyTracker } from '../../src/features/tracker/model/empty.ts';
import type { TrackerData } from '../../src/features/tracker/model/types.ts';
import { test } from './harness.ts';

/** Stand-ins with the same revision rule as the Postgres tables. */
function memoryRepo(): TrackerRepo {
  let doc: TrackerData = emptyTracker();
  return {
    where: 'memory',
    read: async () => doc,
    async write(data, baseRev) {
      if (doc.rev !== baseRev) return false;
      doc = data;
      return true;
    },
  };
}

function memoryState(): StateStore {
  const rows = new Map<string, { data: unknown; rev: number }>();
  return {
    read: async (key) => rows.get(key) ?? { data: null, rev: 0 },
    async write(key, data, baseRev) {
      if ((rows.get(key)?.rev ?? 0) !== baseRev) return false;
      rows.set(key, { data, rev: baseRev + 1 });
      return true;
    },
  };
}

async function serve(handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => unknown) {
  const server = createServer((req, res) => void handler(req, res, () => res.writeHead(404).end()));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  return { server, port: (server.address() as { port: number }).port };
}

test('the tracker API saves, and refuses a stale write', async () => {
  const { server, port } = await serve(trackerHandler(memoryRepo()));
  const url = `http://localhost:${port}/api/tracker`;
  const put = (baseRev: number, data: unknown) => fetch(url, { method: 'PUT', body: JSON.stringify({ baseRev, data }) });
  try {
    const first = (await (await fetch(url)).json()) as { data: { rev: number }; backend: string };
    assert.equal(first.data.rev, 0);
    assert.equal(first.backend, 'postgres');
    const ok = await put(0, { ...emptyTracker(), onboarded: true });
    assert.equal(ok.status, 200);
    assert.equal(((await ok.json()) as { data: { rev: number } }).data.rev, 1);
    assert.equal((await put(0, emptyTracker())).status, 409);
    assert.equal((await put(1, { nope: true })).status, 400);
  } finally {
    server.close();
  }
});

test('the app-state API keeps one document per key, and refuses a stale write', async () => {
  const store = memoryState();
  const { server, port } = await serve(stateHandler(async () => store));
  const url = (key: string) => `http://localhost:${port}/api/state/${key}`;
  const put = (key: string, baseRev: number, data: unknown) => fetch(url(key), { method: 'PUT', body: JSON.stringify({ baseRev, data }) });
  try {
    assert.deepEqual(await (await fetch(url('dsa-progress'))).json(), { data: null, rev: 0 });
    const ok = await put('dsa-progress', 0, { a: 1 });
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), { data: { a: 1 }, rev: 1 });
    const stale = await put('dsa-progress', 0, { a: 2 });
    assert.equal(stale.status, 409);
    assert.deepEqual(((await stale.json()) as { data: unknown }).data, { a: 1 });
    assert.equal((await put('sd-boards', 0, { b: 1 })).status, 200);
    assert.equal((await put('dsa-progress', 1, null)).status, 400);
    assert.equal((await fetch(url('../etc'))).status, 404);
  } finally {
    server.close();
  }
});

test('the APIs refuse requests from other websites and other hosts', async () => {
  const { server, port } = await serve(trackerHandler(memoryRepo()));
  const url = `http://localhost:${port}/api/tracker`;
  try {
    assert.equal((await fetch(url)).status, 200); // curl-style: no Origin
    assert.equal((await fetch(url, { headers: { Origin: `http://localhost:${port}` } })).status, 200);
    assert.equal((await fetch(url, { headers: { Origin: 'https://evil.example' } })).status, 403);
    assert.equal((await fetch(url, { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
    // fetch drops a custom Host, so send this one raw (what a DNS-rebinding page would send).
    const rebound = await new Promise<number>((done) => request({ port, path: '/api/tracker', headers: { Host: 'evil.example' } }, (r) => done(r.statusCode ?? 0)).end());
    assert.equal(rebound, 403);
  } finally {
    server.close();
  }
});
