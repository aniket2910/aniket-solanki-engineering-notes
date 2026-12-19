import type { Plugin } from 'vite';
import { aiHandler } from './ai/api.ts';
import { trackerHandler } from './api.ts';
import { pickRepo } from './pickRepo.ts';

/**
 * Serves the tracker and AI APIs from the Vite dev and preview servers, so `npm run dev` is all it takes.
 * Data goes to ./data (git-ignored), TRACKER_DATA_DIR, or Postgres when DATABASE_URL is set.
 */
export function trackerApi(): Plugin {
  let repo: ReturnType<typeof pickRepo> | undefined;
  const store = () => (repo ??= pickRepo());
  let handler: ReturnType<typeof trackerHandler> | undefined;
  const get = () => (handler ??= trackerHandler(store()));
  const ai = aiHandler(store);
  return {
    name: 'tracker-api',
    configureServer(server) {
      server.middlewares.use(get());
      server.middlewares.use(ai);
    },
    configurePreviewServer(server) {
      server.middlewares.use(get());
      server.middlewares.use(ai);
    },
  };
}
