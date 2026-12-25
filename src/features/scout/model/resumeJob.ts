// Handing a job to the resume builder: what it is, and which of your bullets speak to it.

import type { ResumeJob } from '../../tracker/model/tailor.ts';
import type { Accomplishment, Lane } from '../../tracker/model/types.ts';
import { skillKey } from './skills.ts';
import type { Lead } from './types.ts';

export function laneOf(role: string): Lane {
  if (/full[\s-]?stack/i.test(role)) return 'fullstack';
  if (/front[\s-]?end|\bui\b/i.test(role)) return 'frontend';
  return /back[\s-]?end/i.test(role) ? 'backend' : 'fullstack';
}

/** The job's skills, spelled the way your accomplishments spell them, so "ReactJS" ranks your React work. */
export function resumeJob(l: Lead, accs: Accomplishment[]): ResumeJob {
  const wanted = new Set(l.stack.map(skillKey));
  const mine = accs.flatMap((a) => a.skills).filter((s) => wanted.has(skillKey(s)));
  return { id: l.id, company: l.company, role: l.role, url: l.url, board: l.board, lane: laneOf(l.role), stack: [...new Set([...mine, ...l.stack])] };
}
