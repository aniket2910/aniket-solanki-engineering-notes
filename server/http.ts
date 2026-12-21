// Small helpers shared by the tracker and AI APIs.

import type { IncomingMessage, ServerResponse } from 'node:http';

export type Next = (err?: unknown) => void;

export function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export function readBody(req: IncomingMessage, maxBytes = 5 * 1024 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > maxBytes) reject(new Error('Body too large'));
      else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/**
 * Only this machine, and only the app's own page, may use the APIs: the data is personal and the AI
 * keys are yours. The Host check stops DNS rebinding. The Origin and Sec-Fetch-Site checks stop
 * cross-site requests: without them any website open in your browser could send a "simple" POST to
 * localhost and start AI calls on your key. Tools like curl send neither header and are allowed.
 */
export function isTrusted(req: IncomingMessage): boolean {
  const host = req.headers.host ?? '';
  if (!LOCAL_HOST.test(host)) return false;
  if (req.headers['sec-fetch-site'] === 'cross-site') return false;
  const origin = req.headers.origin;
  if (!origin || origin === 'null') return !origin;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
