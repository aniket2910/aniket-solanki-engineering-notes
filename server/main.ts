// The production web server: `npm run build && npm start` locally, or the `app` service in docker-compose.yml.
// The server itself lives in app.ts, shared with the desktop app.

import { resolve } from 'node:path';
import { startServer } from './app.ts';

const port = Number(process.env.PORT ?? 5180);
const host = process.env.HOST ?? '127.0.0.1';

const { repo } = await startServer({ port, host, distDir: resolve('dist') });
try {
  console.log(`Engineering Notes on http://localhost:${port}, tracker in ${(await repo).where}`);
} catch (err) {
  console.error(`Tracker storage failed: ${err instanceof Error ? err.message : String(err)}`);
}
