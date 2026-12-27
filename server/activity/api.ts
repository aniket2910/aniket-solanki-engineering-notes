// POST /api/activity { site, user, since? } → what that public profile shows. Nothing is stored here:
// the app adds the answer to its own saved activity. `since` is a year, so a later sync asks for less.

import type { IncomingMessage, ServerResponse } from 'node:http';
import { isSite, SITE } from '../../src/features/activity/model/sites.ts';
import type { Fetched, Site } from '../../src/features/activity/model/types.ts';
import { isTrusted, readBody, send, type Next } from '../http.ts';
import { codeforces } from './codeforces.ts';
import { SiteError } from './get.ts';
import { github } from './github.ts';
import { gitlab } from './gitlab.ts';
import { leetcode } from './leetcode.ts';

export type Readers = Record<Site, (user: string, since?: number) => Promise<Fetched>>;

export function activityHandler(readers: Readers = { github, leetcode, gitlab, codeforces }) {
  return async (req: IncomingMessage, res: ServerResponse, next: Next) => {
    if ((req.url ?? '').split('?')[0] !== '/api/activity') return next();
    if (!isTrusted(req)) return send(res, 403, { error: 'Local only' });
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
    try {
      const { site, user, since } = JSON.parse(await readBody(req, 2000)) as { site?: unknown; user?: unknown; since?: unknown };
      if (!isSite(site)) return send(res, 400, { error: 'Unknown site' });
      if (typeof user !== 'string' || !SITE[site].valid.test(user)) return send(res, 400, { error: `That does not look like a ${SITE[site].label} username.` });
      const year = typeof since === 'number' && Number.isInteger(since) && since >= 2000 && since <= new Date().getUTCFullYear() ? since : undefined;
      send(res, 200, await readers[site](user, year));
    } catch (err) {
      send(res, err instanceof SiteError ? 502 : 500, { error: err instanceof SiteError ? err.message : 'The activity could not be read.' });
    }
  };
}
