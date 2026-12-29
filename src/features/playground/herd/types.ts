// The thundering herd model: what you can change, and what one run gives back.

/** Why many requests miss the cache at the same moment. */
export type Cause = 'hot' | 'mass' | 'restart';
/** Who joins a rebuild that is already running: nobody, requests on the same server, or all servers. */
export type Merge = 'off' | 'server' | 'shared';

export interface Fixes {
  merge: Merge;
  jitter: boolean;
  early: boolean;
  stale: boolean;
  cap: boolean;
  replica: boolean;
}

export interface Settings {
  /** Page requests a second. */
  rps: number;
  /** Time the database needs to rebuild one cached item. */
  queryMs: number;
  /** Queries the database runs at the same time. */
  connections: number;
  servers: number;
}

/** One tenth of a second of the run. */
export interface Sample {
  requests: number;
  hits: number;
  /** Most queries waiting for a connection. */
  waiting: number;
  running: number;
  failed: number;
}

export interface Run {
  samples: Sample[];
  requests: number;
  hits: number;
  stale: number;
  /** Answered after waiting for the database. */
  waited: number;
  failed: number;
  /** Still waiting when the run ends. */
  open: number;
  rebuilds: number;
  peakWaiting: number;
  /** Slowest successful page request, in ms. */
  slowest: number;
  /** Requests of the other features that use the same database. */
  other: { requests: number; failed: number };
}

export const NO_FIXES: Fixes = { merge: 'off', jitter: false, early: false, stale: false, cap: false, replica: false };
export const DEFAULTS: Settings = { rps: 3000, queryMs: 200, connections: 50, servers: 6 };

/** Fixed parts of the model, in ms unless the name says something else. */
export const MODEL = {
  length: 30_000,
  step: 20,
  sample: 100,
  ttl: 10_000,
  staleFor: 10_000,
  timeout: 2_000,
  restartAt: 8_000,
  /** Random expiry gives an item between 30% and 100% of the normal time. */
  jitterShare: 0.7,
  /** Early refresh starts in this last part of an item's life. */
  earlyShare: 0.2,
  /** Items in the cache when the problem is not about one hot item. */
  items: 200,
  otherRps: 100,
  otherQueryMs: 20,
} as const;
