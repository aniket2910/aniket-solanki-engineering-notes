// What the AI features (Phase 6) save into the tracker. Every result records when it was made
// and by which provider, and is only advice: nothing here changes an application by itself.

import type { CompanySize, Source, WorkMode } from './types.ts';
import type { Topic, Went } from './roundTypes.ts';

export interface Link {
  title: string;
  url: string;
}

interface Made {
  /** ISO date it was made. */
  on: string;
  /** "anthropic · claude-opus-5-5", "claude-code", … */
  by: string;
}

/** F4: what the company is like, and facts that can be copied into the application. */
export interface Research extends Made {
  summary: string;
  culture: string;
  salary: string;
  locations: string[];
  size: string;
  news: string[];
  /** Facts in the application's own shape; "Use these" copies them over. */
  facts: { salaryMin?: number; salaryMax?: number; location?: string; workMode?: WorkMode; size?: CompanySize; stack: string[] };
  /** How it lines up with your target, in a sentence or two. */
  fitNote: string;
  sources: Link[];
}

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface PrepRound {
  name: string;
  /** What the round looks like: format, tools, what they judge. */
  covers: string;
  topic: Topic;
  /** How hard candidates report it, and how long it usually runs. */
  difficulty?: Difficulty;
  minutes?: number;
  questions: { text: string; url?: string }[];
}

/** F5: how the company interviews, round by round, with questions people reported. */
export interface Prep extends Made {
  process: string;
  rounds: PrepRound[];
  tips: string[];
  sources: Link[];
}

/** F6: a second opinion on a logged round. */
export interface Review extends Made {
  strengths: string[];
  gaps: string[];
  revise: { topic: Topic; what: string }[];
}

/** F3: a draft application read out of a sentence you typed. You confirm it before it is saved. */
export interface QuickDraft {
  company: string;
  role: string;
  source: Source;
  appliedOn?: string;
  jdUrl: string;
  location: string;
  workMode?: WorkMode;
  salaryMax?: number;
  notes: string;
}

/** G2: a round log read out of a spoken (or typed) debrief. It fills the round form; you save it. */
export interface Debrief {
  questions: { text: string; topic: Topic; went?: Went }[];
  went?: Went;
  outcome: 'pending' | 'passed' | 'failed';
  feedback: string;
  reflection: string;
}
