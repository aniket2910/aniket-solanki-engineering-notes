// The tracker's data as one JSON document, stored in your local Postgres (or this browser in a static build).

import type { Accomplishment, Answer, Profile, ResumeVersion, Role, Story } from './journalTypes.ts';
import type { Prep, Research } from './aiTypes.ts';
import type { Offer } from './offer.ts';
import type { WeeklyRead } from './weeklyRead.ts';
import type { Round } from './roundTypes.ts';
export type { Debrief, Difficulty, Link, Prep, PrepRound, QuickDraft, Research, Review } from './aiTypes.ts';
export type { Question, Round, RoundKind, Topic, Went } from './roundTypes.ts';
export type { Accomplishment, Answer, AnswerTopic, Lane, Profile, ProfileLink, Quality, ResumeVersion, Role, Story, WinKind } from './journalTypes.ts';
export type WorkMode = 'remote' | 'hybrid' | 'onsite';
export type CompanySize = 'startup' | 'scaleup' | 'enterprise';
export type Source = 'referral' | 'linkedin' | 'career-page' | 'recruiter' | 'job-board' | 'other';
export type Fit = 'strong' | 'borderline' | 'below';

export type Status = 'wishlist' | 'applied' | 'screening' | 'interviewing' | 'offer' | 'rejected-no-interview' | 'rejected-after-interview' | 'withdrawn' | 'ghosted';

/** What you are looking for in one year, for example "SDE-2 Frontend". The year defaults to the one it was set in. */
export interface Target {
  id: string;
  year: number;
  title: string;
  currency: string;
  salaryMin?: number;
  salaryIdeal?: number;
  locations: string[];
  workModes: WorkMode[];
  sizes: CompanySize[];
  stack: string[];
  cultureWants: string[];
  dealBreakers: string[];
  mustHaves: string[];
  notes: string;
}

/** What you know about one opening, compared against the target to work out the fit. */
export interface Facts {
  salaryMin?: number;
  salaryMax?: number;
  location: string;
  workMode?: WorkMode;
  size?: CompanySize;
  stack: string[];
  /** Must-have text → met (true) or not met (false). Missing means not known yet. */
  mustHaves: Record<string, boolean>;
  /** Deal-breaker text → present at this company (true) or not (false). */
  dealBreakers: Record<string, boolean>;
}

export interface TimelineEvent {
  id: string;
  on: string;
  kind: 'created' | 'status' | 'note' | 'round';
  text: string;
}

export interface Application {
  id: string;
  targetId?: string;
  company: string;
  role: string;
  source: Source;
  jdUrl: string;
  jdText: string;
  resume: string;
  appliedOn?: string;
  status: Status;
  /** For "rejected after interview": the round it ended at. */
  endedAtRound: string;
  offer?: Offer; // I7: the offer and its figures
  nextAction: string;
  nextActionOn?: string;
  facts: Facts;
  fitOverride?: Fit;
  notes: string;
  rounds: Round[];
  events: TimelineEvent[];
  /** AI research (F4) and interview prep (F5), when you asked for them. */
  research?: Research;
  prep?: Prep;
  createdAt: string;
  updatedAt: string;
}

/** Which slice of the applications to show. The year is picked separately. */
export interface TrackerFilter {
  stage: string;
  targetId: string;
  fit: string;
  month: string;
  source: string;
  query: string;
}

export interface FilterPreset {
  id: string;
  name: string;
  filter: TrackerFilter;
}

export interface TrackerData {
  version: 1;
  /** Bumped on every save, so two tabs cannot silently overwrite each other. */
  rev: number;
  onboarded: boolean;
  targets: Target[];
  applications: Application[];
  presets: FilterPreset[];
  roles: Role[];
  accomplishments: Accomplishment[];
  stories: Story[];
  resumes: ResumeVersion[];
  profile: Profile;
  answers: Answer[]; // Me → Answers
  /** I24: the written weekly reads, newest first. */
  reads: WeeklyRead[];
  /** An application with no reply this many days after applying is flagged as maybe ghosted. */
  ghostAfterDays: number;
}
