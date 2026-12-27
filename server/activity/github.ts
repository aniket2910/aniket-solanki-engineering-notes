// GitHub: the public contribution calendar for each year, and public commits by name.

import type { Fetched, Item } from '../../src/features/activity/model/types.ts';
import { get, getJson, noUser, SiteError } from './get.ts';

const SITE = 'GitHub';

/** Reads the counts from the calendar page: each day cell has an id, and a tooltip for that id has the count. */
export function readCalendar(html: string): Record<string, number> {
  const counts = new Map([...html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contribution/g)].map((m) => [m[1], m[2] === 'No' ? 0 : Number(m[2].replace(/,/g, ''))]));
  const days: Record<string, number> = {};
  for (const [cell] of html.matchAll(/<td[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const [date, id] = [/data-date="([^"]+)"/.exec(cell)?.[1], /\bid="([^"]+)"/.exec(cell)?.[1]];
    const n = id ? counts.get(id) : undefined;
    if (date && n !== undefined) days[date] = n;
  }
  return days;
}

interface Found {
  items?: { sha: string; html_url: string; commit: { message: string; author: { date: string } }; repository: { full_name: string } }[];
}

async function commits(user: string, pages: number): Promise<Item[]> {
  const out: Item[] = [];
  for (let page = 1; page <= pages; page++) {
    const { items = [] } = await getJson<Found>(`https://api.github.com/search/commits?q=author:${user}&sort=author-date&per_page=100&page=${page}`, SITE);
    out.push(...items.map((c): Item => ({ id: `github:${c.sha}`, site: 'github', on: c.commit.author.date.slice(0, 10), kind: 'change', title: c.commit.message.split('\n')[0].slice(0, 200), url: c.html_url, where: c.repository.full_name })));
    if (items.length < 100) break;
  }
  return out;
}

export async function github(user: string, since?: number): Promise<Fetched> {
  const thisYear = new Date().getUTCFullYear();
  let from = since;
  if (!from) {
    const res = await get(`https://api.github.com/users/${user}`, SITE);
    if (res.status === 404) throw noUser(SITE, user);
    if (!res.ok) throw new SiteError(`${SITE} answered with an error (${res.status}).`);
    from = Number(((await res.json()) as { created_at: string }).created_at.slice(0, 4));
  }
  const years = Array.from({ length: thisYear - from + 1 }, (_, i) => from + i);
  const calendars = await Promise.all(
    years.map(async (y) => {
      const res = await get(`https://github.com/users/${user}/contributions?from=${y}-01-01&to=${y}-12-31`, SITE);
      if (res.status === 404) throw noUser(SITE, user);
      return res.ok ? readCalendar(await res.text()) : {};
    }),
  );
  const days = Object.assign({}, ...calendars) as Record<string, number>;
  if (!Object.keys(days).length) throw new SiteError(`${SITE} answered, but its calendar could not be read.`);
  // The names are a bonus: the calendar still counts when the search is busy.
  const items = await commits(user, since ? 1 : 5).catch(() => []);
  return { days, items, stats: {} };
}
