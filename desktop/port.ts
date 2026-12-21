// The local server keeps the same port between launches. The page's localStorage (theme, the
// board/list choice, DSA mode) belongs to its origin, port included, so a new random port every
// launch made the desktop app forget those settings each time. The port is saved in server.json.

import { app } from 'electron';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { startServer, type RunningServer, type ServerOptions } from '../server/app.ts';

const DEFAULT_PORT = 51880;
const file = () => join(app.getPath('userData'), 'server.json');

function savedPort(): number {
  try {
    const { port } = JSON.parse(readFileSync(file(), 'utf8')) as { port?: unknown };
    return typeof port === 'number' && port > 1024 && port < 65536 ? port : DEFAULT_PORT;
  } catch {
    return DEFAULT_PORT;
  }
}

/** Starts on the saved port; if another program holds it, on a free one, which is saved for next time. */
export async function startOnStablePort(options: Omit<ServerOptions, 'port'>): Promise<RunningServer> {
  const wanted = savedPort();
  const running = await startServer({ ...options, port: wanted }).catch((err: NodeJS.ErrnoException) => {
    if (err.code !== 'EADDRINUSE') throw err;
    return startServer({ ...options, port: 0 });
  });
  if (running.port !== wanted) {
    try {
      writeFileSync(file(), JSON.stringify({ port: running.port }));
    } catch {
      /* next launch tries the default again */
    }
  }
  return running;
}
