// The tracker API: GET /api/tracker returns the document, PUT replaces it.
// A PUT names the revision it was based on; if the stored one moved on since (another tab, or the
// other app on the same Postgres), it is refused.

import type { IncomingMessage, ServerResponse } from 'node:http';
import { parseTracker } from '../src/features/tracker/model/validate.ts';
import { isTrusted, readBody, send, type Next } from './http.ts';
import type { TrackerRepo } from './repo.ts';

const PATH = '/api/tracker';

// One write at a time, so two quick saves cannot interleave.
let queue: Promise<unknown> = Promise.resolve();
const serial = <T>(job: () => Promise<T>) => {
  const run = queue.then(job, job);
  queue = run.catch(() => undefined);
  return run;
};

async function put(repo: TrackerRepo, req: IncomingMessage, res: ServerResponse) {
  const body = JSON.parse(await readBody(req)) as { baseRev?: unknown; data?: unknown };
  const data = parseTracker(body.data);
  if (!data || typeof body.baseRev !== 'number') return send(res, 400, { error: 'Not tracker data' });
  await serial(async () => {
    const current = await repo.read();
    if (current.rev !== body.baseRev) return send(res, 409, { error: 'Changed elsewhere', data: current });
    const next = { ...data, rev: current.rev + 1 };
    if (!(await repo.write(next, current.rev))) return send(res, 409, { error: 'Changed elsewhere', data: await repo.read() });
    send(res, 200, { data: next });
  });
}

/** Connect-style middleware for the Vite dev and preview servers and for server/main.ts. */
export function trackerHandler(store: TrackerRepo | (() => Promise<TrackerRepo>)) {
  const ready = typeof store === 'function' ? store : async () => store;
  return async (req: IncomingMessage, res: ServerResponse, next: Next) => {
    const path = (req.url ?? '').split('?')[0];
    if (path !== PATH) return next();
    if (!isTrusted(req)) return send(res, 403, { error: 'Local only' });
    try {
      const repo = await ready();
      if (req.method === 'GET') return send(res, 200, { data: await repo.read(), backend: 'postgres', where: repo.where });
      if (req.method === 'PUT') return await put(repo, req, res);
      send(res, 405, { error: 'Method not allowed' });
    } catch (err) {
      send(res, 500, { error: err instanceof Error ? err.message : 'Failed' });
    }
  };
}
