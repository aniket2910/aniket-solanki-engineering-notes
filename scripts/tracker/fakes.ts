// Stand-ins for the AI services, so the adapters are tested end to end without keys or cost.

import { createServer, type IncomingMessage } from 'node:http';
import { chmod, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export type Seen = { path: string; headers: IncomingMessage['headers']; body: Record<string, unknown> };

/** A local HTTP server that answers each POST with reply(seen, n). */
export async function fakeServer(reply: (seen: Seen, n: number) => unknown) {
  const seen: Seen[] = [];
  const server = createServer((req, res) => {
    let raw = '';
    req.on('data', (c: Buffer) => (raw += c.toString()));
    req.on('end', () => {
      const s = { path: req.url ?? '', headers: req.headers, body: JSON.parse(raw || '{}') as Record<string, unknown> };
      seen.push(s);
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(reply(s, seen.length)));
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address() as { port: number };
  return { url: `http://127.0.0.1:${port}`, seen, close: () => server.close() };
}

/** A fake `claude` command that records its arguments and environment, then prints `output`. */
export async function fakeClaude(output: unknown) {
  const dir = await mkdtemp(join(tmpdir(), 'fake-claude-'));
  const log = join(dir, 'args.json');
  const script = `#!/usr/bin/env node
const fs = require('node:fs');
let input = '';
process.stdin.on('data', (c) => (input += c));
process.stdin.on('end', () => {
  fs.writeFileSync(${JSON.stringify(log)}, JSON.stringify({ args: process.argv.slice(2), input, hasKey: 'ANTHROPIC_API_KEY' in process.env, cwd: process.cwd() }));
  process.stdout.write(${JSON.stringify(JSON.stringify(output))});
});
`;
  await writeFile(join(dir, 'claude'), script);
  await chmod(join(dir, 'claude'), 0o755);
  return { dir, log };
}

export const message = (content: unknown[], stop_reason: string) => ({
  id: 'msg_fake',
  type: 'message',
  role: 'assistant',
  model: 'claude-opus-5-5',
  content,
  stop_reason,
  stop_sequence: null,
  usage: { input_tokens: 1, output_tokens: 1 },
});
