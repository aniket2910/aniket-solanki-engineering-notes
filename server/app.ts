// One Node HTTP server with the built app from dist/ plus the tracker and AI APIs.
// Shared by the web server (server/main.ts, Docker) and the desktop app (desktop/main.ts),
// so neither depends on the folder it was started from.

import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { aiHandler } from './ai/api.ts';
import { trackerHandler } from './api.ts';
import { pickRepo } from './pickRepo.ts';
import type { TrackerRepo } from './repo.ts';
import { serveStatic } from './static.ts';

export type ServerOptions = {
  /** 0 lets the OS pick a free port. */
  port: number;
  host: string;
  /** The Vite build: index.html and assets/. */
  distDir: string;
  /** The notes the AI memory indexes. Defaults to NOTES_CONTENT_DIR, then ./content. */
  contentDir?: string;
};

export type RunningServer = {
  server: Server;
  /** The address the app is on, for example http://127.0.0.1:5180. */
  url: string;
  port: number;
  repo: Promise<TrackerRepo>;
};

export function startServer({ port, host, distDir, contentDir }: ServerOptions): Promise<RunningServer> {
  const repo = pickRepo();
  const api = trackerHandler(repo);
  const ai = aiHandler(() => repo, contentDir);
  const files = serveStatic(distDir);
  const server = createServer((req, res) => void api(req, res, () => void ai(req, res, () => void files(req, res))));

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.off('error', reject);
      const actual = (server.address() as AddressInfo).port;
      resolve({ server, url: `http://${host.includes(':') ? `[${host}]` : host}:${actual}`, port: actual, repo });
    });
  });
}
