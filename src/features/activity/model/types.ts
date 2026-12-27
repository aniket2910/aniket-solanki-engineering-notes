// Work you do on other sites, read from your public profile there. Only the username is needed.

export type Site = 'github' | 'leetcode' | 'gitlab' | 'codeforces';

export interface Account {
  site: Site;
  user: string;
  /** ISO time of the last successful sync. */
  syncedAt?: string;
  /** Why the last sync failed, in plain words. */
  problem?: string;
}

/** One named thing: a problem you solved or a change you made. */
export interface Item {
  id: string;
  site: Site;
  on: string;
  kind: 'problem' | 'change';
  title: string;
  url: string;
  /** The repository a change was made in. */
  where?: string;
  /** "Medium", or a Codeforces rating. */
  level?: string;
  tags?: string[];
}

export interface SiteStats {
  solved?: { total: number; easy: number; medium: number; hard: number };
  rating?: number;
  topics?: { name: string; count: number }[];
}

/** What the server reads for one account. */
export interface Fetched {
  days: Record<string, number>;
  items: Item[];
  stats: SiteStats;
}

export interface ActivityState {
  version: 1;
  accounts: Account[];
  days: Partial<Record<Site, Record<string, number>>>;
  items: Item[];
  stats: Partial<Record<Site, SiteStats>>;
}
