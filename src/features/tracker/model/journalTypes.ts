// The career journal (Phase 5): where you worked, what you achieved each year, the stories you
// tell about it in interviews, and the resume versions you sent out.

import type { CardPrefs } from '../../me/model/card.ts';
import type { ResumePage } from '../../resume/model/types.ts';

/** One job: company, title and dates as "YYYY-MM". No end means you are still there. */
export interface Role {
  id: string;
  company: string;
  title: string;
  start: string;
  end?: string;
  location: string;
  summary: string;
}

/** What kind of entry: work you did, or a promotion, bonus, award or certification you got. */
export type WinKind = 'work' | 'promotion' | 'bonus' | 'award' | 'certification';
/** What an entry shows about you, for the medals in your journey. */
export type Quality = 'ownership' | 'leadership' | 'mentorship' | 'communication' | 'accountability';
/** The resume lanes a bullet fits. */
export type Lane = 'frontend' | 'backend' | 'fullstack' | 'cloud' | 'leadership';

/** One thing you did (or got), written while you still remember the numbers. */
export interface Accomplishment {
  id: string;
  kind: WinKind;
  year: number;
  /** 1 to 12, when you remember it. */
  month?: number;
  roleId?: string;
  title: string;
  situation: string;
  action: string;
  result: string;
  /** The measurable part, for example "p95 load time 4.1s → 1.3s". */
  metric: string;
  skills: string[];
  lanes: Lane[];
  /** One resume line. When empty, the builder writes one from the action and the result. */
  bullet: string;
  strongest: boolean;
  /** Missing until you have looked at it: an empty list means it proves none of them. */
  qualities?: Quality[];
}

/** An interview story built on an accomplishment, and the rounds where you told it. */
export interface Story {
  id: string;
  accomplishmentId?: string;
  title: string;
  /** The questions it answers: "a conflict", "a failure", "leading without authority". */
  prompts: string[];
  situation: string;
  task: string;
  action: string;
  result: string;
  roundIds: string[];
}

/** A resume you sent out. Applications point to it by name. */
export interface ResumeVersion {
  id: string;
  name: string;
  createdOn: string;
  targetId?: string;
  /** Where the file lives: a path on your machine or a link. */
  link: string;
  notes: string;
  /** The resume itself, when it was made here: open it in the editor and download its PDF any time. */
  page?: ResumePage;
}

/** A link with the text it shows as, for example "GitHub" → https://github.com/you. */
export interface ProfileLink {
  label: string;
  url: string;
}

/** What goes at the top and bottom of a resume. Lives in your data file only, never in the repo. */
export interface Profile {
  name: string;
  email: string;
  phone: string;
  location: string;
  links: ProfileLink[];
  /** One summary per lane; the document uses the one for the lane you build for. */
  summaries: Partial<Record<Lane, string>>;
  /** Lines like "Frontend: React, Next.js, TypeScript". */
  skills: string[];
  education: string[];
  /** The professional card's finish, headline and stack (Me → Card). */
  card?: CardPrefs;
}

/** Which part of an interview an answer belongs to. */
export type AnswerTopic = 'intro' | 'gap' | 'resume' | 'behavioral' | 'hr' | 'salary' | 'ask' | 'other';

/** Your own answer to an interview question, in Markdown: personal, so it lives in your data, never in the repo. */
export interface Answer {
  id: string;
  topic: AnswerTopic;
  question: string;
  /** Other ways the same question gets asked. */
  also: string[];
  answer: string;
  /** The story it draws on, if any. */
  storyId?: string;
  /**
   * Set when the answer is tailored for one application: it shows on that application, not in Me.
   * A tailored answer with the same question as a generic one is that answer's company version.
   */
  applicationId?: string;
  updatedOn: string;
}
