// The Anthropic Messages API over plain HTTPS: no vendor SDK. The app talks to every AI provider the
// same way (fetch, JSON in and out), so no provider's code ships in the app or runs at start-up, and
// there is one less third-party package in the supply chain. Only api.anthropic.com is called
// (or ANTHROPIC_BASE_URL, when you set it).

import { AiError } from './provider.ts';

// ANTHROPIC_BASE_URL, the same variable the official tools read, points at a proxy or a test server.
const endpoint = () => `${(process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com').replace(/\/$/, '')}/v1/messages`;
const API_VERSION = '2026-10-21';
const RETRYABLE = new Set([408, 429, 500, 502, 503, 504, 529]);
const MAX_RETRIES = 2;

type ApiError = { error?: { type?: string; message?: string } };

/** Seconds from a retry-after header, else exponential backoff (1 s, 2 s) with jitter. */
const waitFor = (res: Response | undefined, attempt: number) => {
  const after = Number(res?.headers.get('retry-after'));
  const ms = Number.isFinite(after) && after > 0 ? after * 1000 : 1000 * 2 ** attempt + Math.random() * 250;
  return new Promise((r) => setTimeout(r, Math.min(ms, 30_000)));
};

function explain(status: number, body: ApiError): AiError {
  const message = body.error?.message ?? `HTTP ${status}`;
  if (status === 401 || status === 403) return new AiError('The Anthropic API key was refused. Check it in Settings.');
  if (status === 429) return new AiError('Anthropic rate limit reached. Wait a minute and try again.');
  if (status === 529) return new AiError('Anthropic is overloaded right now. Try again in a minute.');
  return new AiError(`Anthropic API error ${status}: ${message}`);
}

/** POST /v1/messages with retries for the errors that retrying can fix. Returns the parsed message. */
export async function postMessages<T>(apiKey: string, body: object, betas: string[]): Promise<T> {
  if (!apiKey) throw new AiError('Add your Anthropic API key in Settings (or set ANTHROPIC_API_KEY).');
  for (let attempt = 0; ; attempt++) {
    let res: Response | undefined;
    try {
      res = await fetch(endpoint(), {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': API_VERSION,
          ...(betas.length ? { 'anthropic-beta': betas.join(',') } : {}),
        },
        body: JSON.stringify(body),
        // Research with web search can take minutes.
        signal: AbortSignal.timeout(6 * 60_000),
      });
    } catch (err) {
      if (attempt < MAX_RETRIES) {
        await waitFor(undefined, attempt);
        continue;
      }
      throw new AiError(`Could not reach Anthropic: ${err instanceof Error ? err.message : String(err)}`);
    }
    if (res.ok) return (await res.json()) as T;
    if (RETRYABLE.has(res.status) && attempt < MAX_RETRIES) {
      await waitFor(res, attempt);
      continue;
    }
    throw explain(res.status, (await res.json().catch(() => ({}))) as ApiError);
  }
}
