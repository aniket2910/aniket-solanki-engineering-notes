// Job Scout's part of the AI API (server/ai/api.ts has already checked the request is local):
//   GET  /api/ai/scout        { run }  the current or last run, or null
//   POST /api/ai/scout        { input } → { run }  start one, or return the one already going
//   POST /api/ai/scout/stop   { run }
//   POST /api/ai/scout/board  { url } → { board, jobs }  is there a readable board behind this link?

import type { IncomingMessage, ServerResponse } from 'node:http';
import { loadSettings } from '../ai/config.ts';
import { AiError, type Provider } from '../ai/provider.ts';
import { boardFromUrl } from '../../src/features/scout/model/boards.ts';
import { pickProvider } from '../ai/pick.ts';
import type { Input } from '../ai/tasks/task.ts';
import { send } from '../http.ts';
import { READERS } from './feeds/readers.ts';
import { currentRun, startRun, stopRun } from './run.ts';

async function findBoard(url: unknown) {
  const at = typeof url === 'string' ? boardFromUrl(url) : undefined;
  if (!at) throw new AiError('Paste a link to a Greenhouse, Lever, Ashby or SmartRecruiters page, for example jobs.lever.co/company.');
  const jobs = await READERS[at.kind](at.slug, '');
  if (!jobs) throw new AiError('There is no public job board at that link.');
  const name = at.slug.replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());
  return { board: { ...at, name }, jobs: jobs.length };
}

export async function scoutRoute(req: IncomingMessage, res: ServerResponse, path: string, body: () => Promise<Record<string, unknown>>) {
  if (path === '/api/ai/scout' && req.method === 'GET') return send(res, 200, { run: currentRun() });
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  if (path === '/api/ai/scout/stop') return send(res, 200, { run: stopRun() });
  if (path === '/api/ai/scout/board') return send(res, 200, await findBoard((await body()).url));
  if (path !== '/api/ai/scout') return send(res, 404, { error: 'Not found' });
  const input = ((await body()).input ?? {}) as Input;
  const settings = await loadSettings();
  // Company boards need no AI, so a run works before any provider is set.
  const provider: Provider | null = settings.provider === 'none' ? null : pickProvider(settings);
  send(res, 202, { run: startRun(input, settings, provider) });
}
