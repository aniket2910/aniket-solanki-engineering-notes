// The saved activity: every sync adds to it, so what a site stops showing is still kept here.

import { isSite } from './sites.ts';
import type { Account, ActivityState, Fetched, Item, Site } from './types.ts';

const MOST_ITEMS = 4000;
type Change = (s: ActivityState) => ActivityState;

export const emptyActivity = (): ActivityState => ({ version: 1, accounts: [], days: {}, items: [], stats: {} });

export function parseActivity(raw: unknown): ActivityState | null {
  const s = raw as Partial<ActivityState> | null;
  if (!s || typeof s !== 'object' || s.version !== 1) return null;
  return {
    version: 1,
    accounts: (Array.isArray(s.accounts) ? s.accounts : []).filter((a) => isSite(a?.site) && typeof a.user === 'string'),
    days: s.days ?? {},
    items: (Array.isArray(s.items) ? s.items : []).filter((i) => isSite(i?.site) && typeof i.on === 'string'),
    stats: s.stats ?? {},
  };
}

const account = (s: ActivityState, site: Site, patch: Partial<Account>) => s.accounts.map((a) => (a.site === site ? { ...a, ...patch } : a));

/** Adds what a sync found. A sync that finishes after its account was removed or changed is dropped. */
export const addFetched = (site: Site, user: string, got: Fetched, at: string): Change => (s) => {
  if (!s.accounts.some((a) => a.site === site && a.user === user)) return s;
  const items = new Map<string, Item>([...s.items, ...got.items].map((i) => [i.id, i]));
  return {
    ...s,
    accounts: account(s, site, { syncedAt: at, problem: undefined }),
    days: { ...s.days, [site]: { ...s.days[site], ...got.days } },
    items: [...items.values()].sort((a, b) => b.on.localeCompare(a.on)).slice(0, MOST_ITEMS),
    stats: { ...s.stats, [site]: got.stats },
  };
};

export const syncFailed = (site: Site, problem: string): Change => (s) => ({ ...s, accounts: account(s, site, { problem }) });

/** Forgets the account and everything read from it. */
export const disconnect = (site: Site): Change => (s) => {
  const { [site]: _days, ...days } = s.days;
  const { [site]: _stats, ...stats } = s.stats;
  return { ...s, accounts: s.accounts.filter((a) => a.site !== site), days, stats, items: s.items.filter((i) => i.site !== site) };
};

/** One account a site: connecting another username replaces the first one's data. */
export const connect = (site: Site, user: string): Change => (s) => {
  const rest = disconnect(site)(s);
  return { ...rest, accounts: [...rest.accounts, { site, user }] };
};
