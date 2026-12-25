// The AI API, local only like the tracker's:
//   GET/PUT /api/ai/config   what is set up (never the keys) / change it
//   POST    /api/ai/test     a tiny call to check the provider answers
//   POST    /api/ai/run/<task>  { input } → { result, by }
//   GET     /api/ai/memory   the local index: where, how many records of each kind
//   POST    /api/ai/memory/sync  embed what changed since the last sync
//   GET/POST /api/ai/scout   the current Job Scout run / start one (/stop ends it), see server/scout
//   GET     /api/ai/usage    the last calls, with estimated tokens sent and recalled

import type { IncomingMessage, ServerResponse } from 'node:http';
import { isTrusted, readBody, send, type Next } from '../http.ts';
import { loadSettings, publicView, saveSettings } from './config.ts';
import { pickProvider } from './pick.ts';
import { AiError } from './provider.ts';
import { runTask, type Recall } from './run.ts';
import { memory, type Memory } from '../memory/memory.ts';
import { usage } from '../memory/pack.ts';
import type { TrackerRepo } from '../repo.ts';
import { scoutRoute } from '../scout/api.ts';

type Repo = () => Promise<TrackerRepo>;

const json = async (req: IncomingMessage) => JSON.parse((await readBody(req, 512 * 1024)) || '{}') as Record<string, unknown>;

async function route(req: IncomingMessage, res: ServerResponse, path: string, mem: Memory, repo?: Repo) {
  if (path === '/api/ai/config' && req.method === 'GET') return send(res, 200, publicView(await loadSettings()));
  if (path === '/api/ai/config' && req.method === 'PUT') {
    await saveSettings(await json(req));
    return send(res, 200, publicView(await loadSettings()));
  }
  if (path === '/api/ai/usage' && req.method === 'GET') return send(res, 200, { calls: usage() });
  if (path === '/api/ai/memory' && req.method === 'GET') return send(res, 200, await mem.status());
  if (path.startsWith('/api/ai/scout')) return scoutRoute(req, res, path, () => json(req));
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  const settings = await loadSettings();
  if (path === '/api/ai/memory/sync') {
    if (!repo) return send(res, 422, { error: 'The index needs the tracker server.' });
    return send(res, 200, { ...(await mem.sync(await (await repo()).read())), ...(await mem.status()) });
  }
  const provider = pickProvider(settings);
  if (path === '/api/ai/test') {
    const answer = await provider.ask({ system: 'You are a health check.', prompt: 'Reply with {"ok": true}.', schema: { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'], additionalProperties: false }, web: false });
    return send(res, 200, { ok: (answer.data as { ok?: unknown })?.ok === true, by: provider.by });
  }
  const task = /^\/api\/ai\/run\/([a-z-]+)$/.exec(path)?.[1];
  if (!task) return send(res, 404, { error: 'Not found' });
  const body = await json(req);
  // Every call that recalls first embeds whatever changed, so the index is never stale.
  const recall: Recall | undefined = repo && settings.embedModel ? async (q, k, kinds) => (await mem.sync(await (await repo()).read()), mem.recall(q, k, kinds)) : undefined;
  const out = await runTask(task, (body.input ?? {}) as Record<string, unknown>, settings, provider, recall);
  send(res, 200, { result: out.result, by: out.by, web: out.web });
}

export function aiHandler(repo?: Repo, contentDir?: string) {
  const mem = memory(loadSettings, contentDir);
  return async (req: IncomingMessage, res: ServerResponse, next: Next) => {
    const path = (req.url ?? '').split('?')[0];
    if (!path.startsWith('/api/ai/')) return next();
    if (!isTrusted(req)) return send(res, 403, { error: 'Local only' });
    try {
      await route(req, res, path, mem, repo);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed';
      send(res, err instanceof AiError ? 422 : err instanceof SyntaxError ? 400 : 502, { error: message });
    }
  };
}
