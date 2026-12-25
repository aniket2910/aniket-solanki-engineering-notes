// A run while the server is doing it, as the app sees it.

import type { Lead } from './types.ts';

export interface Lane {
  name: string;
  state: 'waiting' | 'searching' | 'done' | 'failed' | 'stopped';
  found: number;
  /** Openings dropped because their page is gone. */
  closed: number;
  /** Progress in words, for lanes that are more than one search. */
  note: string;
  error: string;
}

/** One run, held by the server so it carries on when you change page or close the tab. */
export interface ScoutRun {
  id: string;
  startedAt: string;
  /** The local day it started. */
  day: string;
  finishedAt?: string;
  by: string;
  /** Goes up with every change to `leads`, so the app knows when to save again. */
  rev: number;
  lanes: Lane[];
  leads: Lead[];
  /** Ids of jobs you already had: still open, and now gone. */
  open: string[];
  closed: string[];
}
