// Calls to the public sites: a time limit, and errors a person can act on.

export class SiteError extends Error {}

const HEADERS = { 'User-Agent': 'engineering-notes-app', 'Accept-Language': 'en' };

export async function get(url: string, site: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { ...HEADERS, ...init.headers }, signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new SiteError(`${site} did not answer. Check your connection and try again.`);
  }
  if (res.status === 429 || (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0')) throw new SiteError(`${site} is limiting requests. Try again in an hour.`);
  return res;
}

export async function getJson<T>(url: string, site: string, init?: RequestInit): Promise<T> {
  const res = await get(url, site, init);
  if (!res.ok) throw new SiteError(`${site} answered with an error (${res.status}).`);
  return (await res.json()) as T;
}

export const noUser = (site: string, user: string) => new SiteError(`${site} has no public user called "${user}".`);
export const dayOf = (seconds: number) => new Date(seconds * 1000).toISOString().slice(0, 10);
