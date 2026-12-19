import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { aiHandler } from '../../server/ai/api.ts';
import { test } from './harness.ts';

test('the AI config API saves to .env, never returns a key, and refuses other hosts', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ai-env-'));
  const before = process.env.AI_ENV_FILE;
  process.env.AI_ENV_FILE = join(dir, '.env');
  const handler = aiHandler();
  const server = createServer((req, res) => handler(req, res, () => res.writeHead(404).end()));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address() as { port: number };
  const url = (p: string) => `http://localhost:${port}/api/ai/${p}`;
  try {
    const none = await fetch(url('run/research'), { method: 'POST', body: '{}' });
    assert.equal(none.status, 422);
    const saved = await fetch(url('config'), { method: 'PUT', body: JSON.stringify({ provider: 'anthropic', anthropicKey: 'sk-secret\nEVIL=1', prefilter: true }) });
    const view = (await saved.json()) as Record<string, unknown>;
    assert.equal(view.provider, 'anthropic');
    assert.equal(view.hasAnthropicKey, true);
    assert.ok(!JSON.stringify(view).includes('sk-secret'));
    const env = await readFile(join(dir, '.env'), 'utf8');
    assert.ok(env.includes('ANTHROPIC_API_KEY=sk-secretEVIL=1') && env.includes('AI_PREFILTER=on') && !/^EVIL=/m.test(env));
    // fetch() will not send a made-up Host header, so use a raw request.
    const status = await new Promise<number>((done) => request({ port, path: '/api/ai/config', headers: { Host: 'evil.example' } }, (r) => done(r.statusCode ?? 0)).end());
    assert.equal(status, 403);
  } finally {
    server.close();
    if (before === undefined) delete process.env.AI_ENV_FILE;
    else process.env.AI_ENV_FILE = before;
    await rm(dir, { recursive: true, force: true });
  }
});
