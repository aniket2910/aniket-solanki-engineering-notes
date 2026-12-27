// GitLab.com: the public calendar (the last year) and recent public events.

import type { Fetched, Item } from '../../src/features/activity/model/types.ts';
import { getJson, noUser } from './get.ts';

const SITE = 'GitLab';
interface Event {
  id: number;
  action_name: string;
  target_type: string | null;
  target_title: string | null;
  created_at: string;
  push_data?: { commit_count: number; commit_title: string | null };
}

const nameOf = (e: Event) => (e.push_data ? (e.push_data.commit_title ?? 'Pushed changes') : [e.action_name, e.target_title].filter(Boolean).join(': '));

export async function gitlab(user: string, since?: number): Promise<Fetched> {
  const [me] = await getJson<{ id: number; username: string }[]>(`https://gitlab.com/api/v4/users?username=${encodeURIComponent(user)}`, SITE);
  if (!me) throw noUser(SITE, user);
  const days = await getJson<Record<string, number>>(`https://gitlab.com/users/${encodeURIComponent(me.username)}/calendar.json`, SITE);
  const items: Item[] = [];
  for (let page = 1; page <= (since ? 1 : 5); page++) {
    const events = await getJson<Event[]>(`https://gitlab.com/api/v4/users/${me.id}/events?per_page=100&page=${page}`, SITE).catch(() => []);
    items.push(...events.map((e): Item => ({ id: `gitlab:${e.id}`, site: 'gitlab', on: e.created_at.slice(0, 10), kind: 'change', title: nameOf(e).slice(0, 200), url: `https://gitlab.com/${me.username}` })));
    if (events.length < 100) break;
  }
  return { days, items, stats: {} };
}
