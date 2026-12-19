export type Rating = 'again' | 'shaky' | 'good' | 'easy';

export type ItemProgress = {
  /** Times you rated it. */
  reviews: number;
  last: Rating | null;
  /** ISO day of the last rating. */
  lastDay: string | null;
  /** ISO day it is due again. */
  dueDay: string | null;
  /** Current gap in days. */
  interval: number;
  /** Passed every test in the editor at least once. */
  solved: boolean;
  /** Opened the answer before solving. */
  peeked: boolean;
};

export type ActivityKind = 'review' | 'solve' | 'run' | 'read';
export type DayLog = Partial<Record<ActivityKind, number>>;

/** Same shape as V1's export, so a V1 backup imports as-is. */
export type ProgressState = {
  version: 1;
  items: Record<string, ItemProgress>;
  days: Record<string, DayLog>;
  drafts: Record<string, string>;
};
