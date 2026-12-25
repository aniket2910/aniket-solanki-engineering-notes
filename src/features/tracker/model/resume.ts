// The resume side of the journal: which accomplishments suit a target, how they read as bullets,
// and how each resume version did.

import { reached } from './insights.ts';
import { isAchievement } from './lanes.ts';
import type { Accomplishment, Lane, ResumeVersion } from './journalTypes.ts';
import type { Application, Target } from './types.ts';

const norm = (s: string) => s.trim().toLowerCase();

const bare = (s: string) => s.trim().replace(/\.$/, '');

/** One resume line: the written bullet, or the action and the result, with the number in brackets. */
export function bulletOf(a: Accomplishment): string {
  if (a.bullet.trim()) return a.bullet.trim();
  const text = [bare(a.action) || bare(a.title), bare(a.result)].filter(Boolean).join('. ');
  return a.metric.trim() ? `${text} (${a.metric.trim()}).` : `${text}.`;
}

export type Ranked = { acc: Accomplishment; matched: string[]; score: number };

/**
 * Work accomplishments ordered for a target and lane: the lane counts most, then shared skills,
 * then your "strongest" star, then recency. Promotions, bonuses and awards go under Achievements.
 */
export function rankFor(accs: Accomplishment[], target?: Pick<Target, 'stack'>, lane?: Lane): Ranked[] {
  const wanted = (target?.stack ?? []).map(norm);
  return accs
    .filter((acc) => !isAchievement(acc.kind))
    .map((acc) => {
      const matched = acc.skills.filter((s) => wanted.includes(norm(s)));
      const inLane = lane && (acc.lanes.includes(lane) || (lane === 'fullstack' && acc.lanes.some((l) => l === 'frontend' || l === 'backend'))) ? 20 : 0;
      return { acc, matched, score: inLane + matched.length * 10 + (acc.strongest ? 5 : 0) + (acc.year % 100) / 100 };
    })
    .sort((a, b) => b.score - a.score);
}

/** Plain-text bullets, ready to paste into a resume. */
export const asBullets = (accs: Accomplishment[]) => accs.map((a) => `• ${bulletOf(a)}`).join('\n');

export type ResumeUsage = { resume: ResumeVersion; apps: Application[]; interviewed: number };

/** Applications point at a resume by its name. Interviewed means the application reached an interview. */
export function resumeUsage(resumes: ResumeVersion[], apps: Application[]): ResumeUsage[] {
  return resumes.map((resume) => {
    const mine = apps.filter((a) => a.resume.trim() && norm(a.resume) === norm(resume.name));
    return { resume, apps: mine, interviewed: mine.filter((a) => reached(a) >= 3).length };
  });
}
