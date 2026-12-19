// Interview rounds inside an application (Phase 4).

import type { Review } from './aiTypes.ts';

export type RoundKind = 'screen' | 'dsa' | 'system-design' | 'frontend' | 'behavioural' | 'hiring-manager' | 'take-home' | 'other';
export type Topic = 'dsa' | 'system-design' | 'javascript' | 'react' | 'node' | 'frontend' | 'behavioural' | 'other';
/** How something went, in your own judgement. */
export type Went = 'strong' | 'ok' | 'weak';

export interface Question {
  id: string;
  text: string;
  topic: Topic;
  /** What you answered, in a line or two. */
  answer?: string;
  went?: Went;
}

/** One interview round: what was asked, how it went, what they said, what you take from it. */
export interface Round {
  id: string;
  kind: RoundKind;
  title: string;
  on: string;
  time: string;
  interviewer: string;
  /** How long it actually ran, and how long it was meant to run, in minutes. */
  minutes?: number;
  plannedMinutes?: number;
  questions: Question[];
  went?: Went;
  outcome: 'pending' | 'passed' | 'failed';
  feedback: string;
  reflection: string;
  /** The AI's second opinion (F6), when you asked for one. */
  review?: Review;
}
