// Timed DSA tests: most problems from topics you have revised, one from the topic that comes next.

import type { Rating } from '../../dsa/progress/types.ts';

/** contest: twice a week. weekly: Mondays. unit: month end and the last day of the plan. */
export type TestKind = 'contest' | 'weekly' | 'unit';
/** Where you got stuck, picked before any hint is shown. */
export type Stuck = 'start' | 'better' | 'code' | 'slow' | 'edge' | 'time';

export interface TestProblem {
  id: string;
  /** The topic's group, for example "dsa/13". Hidden until the review. */
  group: string;
  role: 'covered' | 'next';
  /** solved: during the test, even past its time. late: afterwards, the same day. */
  result?: 'solved' | 'late';
  where?: 'app' | 'outside';
  /** Seconds from the start of the test to solving it. */
  seconds?: number;
  stuck?: Stuck;
  tried?: string;
  rated?: Rating;
}

export interface DsaTest {
  /** The day it was scheduled for, or "extra-…" for one you asked for. */
  id: string;
  kind: TestKind;
  minutes: number;
  startedAt: number;
  finishedAt?: number;
  /** The local day it was finished. */
  finishedOn?: string;
  skipped?: boolean;
  problems: TestProblem[];
  /** A unit test also asks questions from the other subjects. */
  questions: { id: string; rated?: Rating }[];
}

export interface TestSize {
  minutes: number;
  covered: number;
  questions: number;
  /** The test and its review, as time in the day. */
  block: number;
}
export type TestSlot = TestSize & { id: string; kind: TestKind };
