// I20: a resume tailored to one job. Your bullets go out numbered (#1, #2…), the model picks and
// orders them against the posting, and this maps its picks back to your accomplishments.

import { bulletOf } from './resume.ts';
import { isAchievement, LANES } from './lanes.ts';
import type { Accomplishment, Lane } from './journalTypes.ts';

export interface Tailor {
  company: string;
  role: string;
  lane: Lane;
  /** What the posting requires, and whether your bullets show it. */
  mustHaves: { text: string; covered: boolean }[];
  picks: { id: string; why: string }[];
  /** What it asks for that you have nothing for: stays off the resume, worth knowing before the interview. */
  gaps: string[];
  summary: string;
  /** Where the posting's text came from. */
  read: 'page' | 'pasted' | 'web' | 'none';
}

/** The opening a resume is being made for, when it came from Job Scout. */
export interface ResumeJob {
  id: string;
  company: string;
  role: string;
  url: string;
  board?: string;
  lane: Lane;
  stack: string[];
}

/** The bullets as the model sees them, and the ids behind each number. */
export function bulletsFor(accs: Accomplishment[]): { lines: string; refs: string[] } {
  const work = accs.filter((a) => !isAchievement(a.kind));
  return {
    lines: work.map((a, i) => `#${i + 1} [${a.lanes.map((l) => LANES[l]).join(', ') || 'untagged'}] (${a.year}) ${bulletOf(a)}${a.skills.length ? ` Skills: ${a.skills.join(', ')}` : ''}`).join('\n'),
    refs: work.map((a) => a.id),
  };
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 600) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function asTailor(v: unknown, refs: string[], read: Tailor['read']): Tailor | undefined {
  if (!isObj(v)) return undefined;
  const seen = new Set<string>();
  const picks = (Array.isArray(v.picks) ? v.picks : []).flatMap((p) => {
    const n = isObj(p) ? Number(String(p.ref ?? '').replace('#', '')) : NaN;
    const id = refs[n - 1];
    if (!id || seen.has(id)) return [];
    seen.add(id);
    return [{ id, why: str((p as Obj).why, 300) }];
  });
  return {
    company: str(v.company, 120),
    role: str(v.role, 160),
    lane: typeof v.lane === 'string' && v.lane in LANES ? (v.lane as Lane) : 'fullstack',
    mustHaves: (Array.isArray(v.mustHaves) ? v.mustHaves : []).flatMap((m) => (isObj(m) && str(m.text) ? [{ text: str(m.text, 200), covered: m.covered === true }] : [])).slice(0, 12),
    picks: picks.slice(0, 10),
    gaps: (Array.isArray(v.gaps) ? v.gaps : []).map((g) => str(g, 200)).filter(Boolean).slice(0, 8),
    summary: str(v.summary, 900),
    read,
  };
}
