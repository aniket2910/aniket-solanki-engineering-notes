// Codeforces: every submission, with each solved problem once, on the day it was first solved.

import type { Fetched, Item } from '../../src/features/activity/model/types.ts';
import { dayOf, get, noUser, SiteError } from './get.ts';

const SITE = 'Codeforces';
interface Submission {
  creationTimeSeconds: number;
  verdict?: string;
  problem: { contestId?: number; index: string; name: string; rating?: number; tags: string[] };
}

async function call<T>(path: string, user: string): Promise<T> {
  const res = await get(`https://codeforces.com/api/${path}`, SITE);
  const body = (await res.json().catch(() => null)) as { status?: string; result?: T; comment?: string } | null;
  if (body?.status === 'OK' && body.result) return body.result;
  if (/not found/i.test(body?.comment ?? '')) throw noUser(SITE, user);
  throw new SiteError(`${SITE} answered with an error. Try again in a minute.`);
}

export function readSubmissions(all: Submission[]): Pick<Fetched, 'days' | 'items'> & { topics: { name: string; count: number }[] } {
  const days: Record<string, number> = {};
  const solved = new Map<string, Item>();
  for (const s of [...all].sort((a, b) => a.creationTimeSeconds - b.creationTimeSeconds)) {
    const on = dayOf(s.creationTimeSeconds);
    days[on] = (days[on] ?? 0) + 1;
    const { contestId, index, name, rating, tags } = s.problem;
    const id = `codeforces:${contestId ?? ''}${index}`;
    if (s.verdict !== 'OK' || solved.has(id)) continue;
    solved.set(id, { id, site: 'codeforces', on, kind: 'problem', title: name, url: contestId ? `https://codeforces.com/contest/${contestId}/problem/${index}` : 'https://codeforces.com/problemset', level: rating ? String(rating) : undefined, tags });
  }
  const topics = new Map<string, number>();
  for (const i of solved.values()) for (const t of i.tags ?? []) if (!t.startsWith('*')) topics.set(t, (topics.get(t) ?? 0) + 1);
  return { days, items: [...solved.values()], topics: [...topics].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count) };
}

/** The whole history each time: "first solved" and the topic counts need it, and it is one request. */
export async function codeforces(user: string): Promise<Fetched> {
  const [me] = await call<{ rating?: number }[]>(`user.info?handles=${encodeURIComponent(user)}`, user);
  const { days, items, topics } = readSubmissions(await call<Submission[]>(`user.status?handle=${encodeURIComponent(user)}`, user));
  return { days, items, stats: { rating: me?.rating, topics, solved: { total: items.length, easy: 0, medium: 0, hard: 0 } } };
}
