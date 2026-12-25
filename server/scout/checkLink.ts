// Is a job link still good? Models can give a link that has closed or never existed, so every link is
// opened once from this machine. Redirects are followed by hand, so a page cannot send the request
// to a private address.

import { publicUrl } from '../ai/fetchPage.ts';

export type Checked = 'live' | 'gone' | 'unknown';

const CLOSED = /no longer (accepting|available|open|active)|(position|job|role|posting|vacancy) (has been |is |was )?(filled|closed|expired|removed)|job (not found|you are looking for)/i;
const MAX_HOPS = 4;
const MAX_BYTES = 800_000;

/** Himalayas asks programs to use this check and not open its job pages. */
const apiFor = (url: URL) => (url.hostname === 'himalayas.app' ? new URL(`/jobs/api${url.pathname}`, url) : undefined);

async function open(raw: string, timeoutMs: number): Promise<Response | undefined> {
  const signal = AbortSignal.timeout(timeoutMs);
  let url = publicUrl(raw);
  for (let hop = 0; url && hop <= MAX_HOPS; hop++) {
    const res = await fetch(url, { redirect: 'manual', signal, headers: { 'User-Agent': 'Mozilla/5.0 (job-tracker; checks one posting)', Accept: 'text/html' } });
    const to = res.status >= 300 && res.status < 400 ? res.headers.get('location') : null;
    if (!to) return res;
    await res.body?.cancel();
    const next = new URL(to, url);
    // Greenhouse sends a closed job back to its board with ?error=true.
    if (next.searchParams.get('error') === 'true') return new Response(null, { status: 410 });
    url = publicUrl(next.href);
  }
  return undefined;
}

/** Only as much of the page as is needed; some careers pages are many megabytes. */
async function start(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let text = '';
  while (text.length < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) return text;
    text += decoder.decode(value, { stream: true });
  }
  await reader.cancel();
  return text;
}

/**
 * live: the page opened and names the role. gone: it is a 404, or says the role is closed.
 * unknown: it blocks scripts or draws itself in the browser, so only you can tell.
 */
export async function checkLink(url: string, role: string, timeoutMs = 8000): Promise<Checked> {
  try {
    const page = publicUrl(url);
    const api = page && apiFor(page);
    const res = await open(api?.href ?? url, timeoutMs);
    if (!res) return 'unknown';
    if (res.status === 404 || res.status === 410) return 'gone';
    if (!res.ok) return 'unknown';
    if (api) return 'live';
    const html = (await start(res)).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').toLowerCase();
    const named = role.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
    const seen = named.filter((w) => html.includes(w)).length;
    if (CLOSED.test(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '))) return 'gone';
    return named.length && seen / named.length >= 0.7 ? 'live' : 'unknown';
  } catch {
    return 'unknown';
  }
}
