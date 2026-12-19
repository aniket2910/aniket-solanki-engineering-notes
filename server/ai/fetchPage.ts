// I20: reads a job posting's text on this machine, so tailoring works with any provider, even
// one that cannot browse. Public web pages only: private and local addresses are refused.

import { isIP } from 'node:net';

const PRIVATE = /^(localhost|.*\.local|.*\.internal|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?|\[?f[cd][0-9a-f]{2}:)/i;

/** True for an http(s) address on the public internet. */
export function publicUrl(raw: string): URL | undefined {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return undefined;
    if (PRIVATE.test(u.hostname) || (isIP(u.hostname) && PRIVATE.test(u.hostname))) return undefined;
    return u;
  } catch {
    return undefined;
  }
}

/** The readable text of an HTML page: no scripts, styles or tags, entities decoded, whitespace folded. */
export function pageText(html: string): string {
  return html
    .replace(/<(script|style|noscript|svg|head)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>|<\/(p|li|h\d|div|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

/** The posting's text, or "" when it cannot be read (refused, timed out, not HTML). */
export async function fetchPage(raw: string, max = 12000, timeoutMs = 8000): Promise<string> {
  const url = publicUrl(raw);
  if (!url) return '';
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(timeoutMs), headers: { 'User-Agent': 'Mozilla/5.0 (job-tracker; reads one posting)', Accept: 'text/html' } });
    if (!publicUrl(res.url || url.href) || !res.ok || !/html|text/.test(res.headers.get('content-type') ?? '')) return '';
    return pageText((await res.text()).slice(0, 600_000)).slice(0, max);
  } catch {
    return '';
  }
}
