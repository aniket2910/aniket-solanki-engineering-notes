// Job Scout: openings Claude found on the web, kept in Postgres next to the tracker.

import type { WorkMode } from '../../tracker/model/types.ts';
import type { Board } from './boards.ts';
export type { Lane, ScoutRun } from './runTypes.ts';

/** GCC: global capability centre, a big company's own tech office in another country. */
export type CompanyType = 'product' | 'gcc' | 'service';
export type Stability = 'steady' | 'watch';
export type LinkState = 'live' | 'unknown';
export type LeadStatus = 'new' | 'saved' | 'hidden';
export type HideReason = 'company' | 'role' | 'skills' | 'pay' | 'senior' | 'place';

/** What you said no to. Jobs with any of these leave your main list, but are never lost. */
export type Avoid = Record<'companies' | 'skills' | 'words' | 'places', string[]>;

/** One opening, as found. The fit is worked out from it when shown, never stored. */
export interface Lead {
  /** Company and role, so the same opening found twice stays one lead. */
  id: string;
  company: string;
  role: string;
  url: string;
  link: LinkState;
  location: string;
  workMode?: WorkMode;
  companyType?: CompanyType;
  currency: string;
  salaryMin?: number;
  salaryMax?: number;
  /** True only when the posting itself states the pay. */
  payStated: boolean;
  paySource: string;
  rating?: number;
  ratingSource: string;
  stack: string[];
  /** The fewest years of experience the posting asks for. */
  minYears?: number;
  stability?: Stability;
  stabilityNote: string;
  culture: string;
  cultureMet: string[];
  /** Must-have or deal-breaker text → true or false. Missing means not known. */
  mustHaves: Record<string, boolean>;
  dealBreakers: Record<string, boolean>;
  why: string;
  concern: string;
  postedOn?: string;
  foundOn: string;
  /** The run that first found it. */
  foundRun?: string;
  seenOn: string;
  /** The day it was found to be gone. */
  closedOn?: string;
  /** The stated pay before it last changed. */
  payWas?: { min?: number; max?: number; on: string };
  /** The company board it came from, as "kind:slug". */
  board?: string;
  /** The job site it was found on, when not on a company board. */
  source?: string;
  status: LeadStatus;
  /** Why you hid it, if you said. */
  hiddenFor?: HideReason;
  /** The application made from it, once added to the board. */
  appId?: string;
}

/** What to search for. Starts as your target; changing it here leaves the target alone. */
export interface Focus {
  skills: string[];
  locations: string[];
  workModes: WorkMode[];
  salaryMin?: number;
  cultureWants: string[];
  /** Skip openings that ask for more years than this. */
  maxYears?: number;
}

export interface RunNote {
  id: string;
  at: string;
  by: string;
  found: number;
  fresh: number;
  closed: number;
  /** Jobs whose stated pay changed. */
  paid: number;
  /** The run's `rev` when it was last saved here. */
  rev: number;
}

export interface Daily {
  /** "09:00", in your own time zone. */
  at: string;
  /** The last day it started, so it runs once a day. */
  lastOn: string;
}

export interface ScoutDoc {
  /** Null while it follows your target. */
  focus: Focus | null;
  leads: Lead[];
  runs: RunNote[];
  /** Company boards you added, or a search found, and the ids of the ones you removed. */
  boards: Board[];
  removed: string[];
  /** Null while the daily run is off. */
  daily: Daily | null;
  avoid: Avoid;
  /** Suggestions you turned down, so they are not made again. */
  ignored: string[];
}
