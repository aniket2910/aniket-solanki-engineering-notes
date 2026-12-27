// The study plan: when you are free, what you want covered, and what each day asks of you.
// Ratings and due days are not kept here: they live with the revision progress every subject shares.

import type { ItemProgress, Rating } from '../../dsa/progress/types.ts';
import type { RoundKind } from '../../tracker/model/roundTypes.ts';
import type { DsaTest } from './testTypes.ts';

/** The four kinds of study session in a day. */
export type Track = 'dsa' | 'theory' | 'design' | 'speaking';
export type ItemKind = 'problem' | 'question' | 'topic' | 'system' | 'answer' | 'asked';

/** One thing to revise: a problem, a question, a System Design page, or one of your own answers. */
export interface PlanItem {
  id: string;
  title: string;
  subtitle: string;
  /** The page it lives on. */
  to: string;
  track: Track;
  subject: string;
  /** The topic it belongs to, for example "dsa/13" (Dynamic Programming). */
  group: string;
  kind: ItemKind;
  /** Minutes to answer aloud, and minutes to work through in full when it is weak. */
  minutes: number;
  fullMinutes: number;
  order: number;
  /** Other ways the same question is asked. */
  also?: string[];
  /** What a page covers, used to find it when a topic went badly. */
  about?: string;
  /** What to check yourself against, in Markdown. */
  answer: string;
}

export interface PlanGroup {
  id: string;
  title: string;
  subject: string;
  track: Track;
  order: number;
  items: PlanItem[];
}

/** Times are "HH:MM"; everything else is minutes. */
export interface PlanSettings {
  start: string;
  days: number;
  wake: string;
  sleep: string;
  morning: number;
  lunch: number;
  dinner: number;
  free: number;
  jobs: number;
  study: number;
  subjects: string[];
}

/** An interview you added to the plan. Rounds dated in Track count too, without adding them here. */
export interface Interview {
  id: string;
  company: string;
  kind: RoundKind;
  on: string;
  applicationId?: string;
}

/** Why an item is in today's plan. */
export type Reason = 'reported' | 'likely' | 'missed' | 'yours' | 'due' | 'new' | 'weak' | 'practice';

export interface PlannedItem {
  id: string;
  track: Track;
  reason: Reason;
  minutes: number;
}

export interface DayPlan {
  on: string;
  /** Changes when the settings, levels or interview change, so the rest of the day is planned again. */
  basis: string;
  /** The test on this day, and the time it takes with its review. */
  test?: { id: string; block: number };
  /** The interview this day prepares for. */
  focus?: string;
  items: PlannedItem[];
  /** Questions reported for the company that no note covers yet. */
  extras: PlanItem[];
}

export interface PlanState {
  version: 1;
  settings: PlanSettings | null;
  /** Your answer in the level check, by group. */
  levels: Record<string, Rating>;
  interviews: Interview[];
  days: Record<string, DayPlan>;
  tests: Record<string, DsaTest>;
}

export type Progress = Record<string, ItemProgress>;
