import type { Plugin } from 'vite';
import { activityHandler } from './activity/api.ts';
import { aiHandler } from './ai/api.ts';
import { trackerHandler } from './api.ts';
import { trackerRepo } from './pickRepo.ts';
import { stateHandler } from './state.ts';

/**
 * Serves the tracker, app-state and AI APIs from the Vite dev and preview servers, so `npm run dev`
 * is all it takes once Postgres is up (`docker compose up -d db`, or DATABASE_URL). See server/db.ts.
 */
export function trackerApi(): Plugin {
  const tracker = trackerHandler(trackerRepo);
  const state = stateHandler();
  const ai = aiHandler(trackerRepo);
  const activity = activityHandler();
  return {
    name: 'tracker-api',
    configureServer(server) {
      server.middlewares.use(tracker);
      server.middlewares.use(state);
      server.middlewares.use(ai);
      server.middlewares.use(activity);
    },
    configurePreviewServer(server) {
      server.middlewares.use(tracker);
      server.middlewares.use(state);
      server.middlewares.use(ai);
      server.middlewares.use(activity);
    },
  };
}
