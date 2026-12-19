// I18: the journal by talking. You say what happened; the assistant asks for the outcome, the
// number and the how (X, Y and Z), so the entry can become a resume bullet, then drafts that bullet.

import { isAchievement, LANES, WIN_KIND } from './lanes.ts';
import type { Accomplishment, Lane, Role, WinKind } from './journalTypes.ts';

export interface WinDraft {
  kind: WinKind;
  year?: number;
  /** The role as said ("at Northwind", "my SDE-2 role"); matched to a role on save. */
  role: string;
  title: string;
  situation: string;
  action: string;
  result: string;
  metric: string;
  skills: string[];
  lanes: Lane[];
  bullet: string;
}

export interface WinTurn {
  ask: string;
  done: boolean;
  draft: WinDraft;
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 1200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const strs = (v: unknown) => (Array.isArray(v) ? v.map((x) => str(x, 60)).filter(Boolean).slice(0, 12) : []);

export const blankWin = (year?: number): WinDraft => ({ kind: 'work', year, role: '', title: '', situation: '', action: '', result: '', metric: '', skills: [], lanes: [], bullet: '' });

export function asWinDraft(v: unknown): WinDraft {
  const d = isObj(v) ? v : {};
  const year = typeof d.year === 'number' && d.year > 1980 && d.year < 2200 ? Math.round(d.year) : undefined;
  return {
    kind: typeof d.kind === 'string' && d.kind in WIN_KIND ? (d.kind as WinKind) : 'work',
    year,
    role: str(d.role, 160),
    title: str(d.title, 160),
    situation: str(d.situation),
    action: str(d.action),
    result: str(d.result),
    metric: str(d.metric, 200),
    skills: strs(d.skills),
    lanes: strs(d.lanes).filter((l): l is Lane => l in LANES),
    bullet: str(d.bullet, 400),
  };
}

export function asWinTurn(v: unknown): WinTurn | undefined {
  if (!isObj(v)) return undefined;
  return { ask: str(v.ask, 600), done: v.done === true, draft: asWinDraft(v.draft) };
}

/** The new draft over the old: nothing said earlier is lost if the model leaves it out. */
export function mergeWin(old: WinDraft, next: WinDraft): WinDraft {
  const pick = (k: 'role' | 'title' | 'situation' | 'action' | 'result' | 'metric' | 'bullet') => next[k] || old[k];
  return {
    kind: next.kind !== 'work' ? next.kind : old.kind,
    year: next.year ?? old.year,
    role: pick('role'),
    title: pick('title'),
    situation: pick('situation'),
    action: pick('action'),
    result: pick('result'),
    metric: pick('metric'),
    skills: [...new Set([...old.skills, ...next.skills])],
    lanes: next.lanes.length ? next.lanes : old.lanes,
    bullet: pick('bullet'),
  };
}

/** What is still missing, in the order to ask: the outcome (X), the number (Y), the how (Z). */
export function missingWin(d: WinDraft): string[] {
  if (isAchievement(d.kind)) return [!d.title && 'what it was', !d.year && 'the year', !d.result && 'what it was for, in one line'].filter((x): x is string => !!x);
  return [
    !d.title && 'what they did, in a few words',
    !d.year && 'the year',
    !d.result && 'the outcome: what changed for users or the business (X)',
    !d.metric && 'the number: before and after, a percentage, or the scope (Y)',
    !d.action && 'how: the specific technical move or decision (Z)',
  ].filter((x): x is string => !!x);
}

/** The role a draft names, by company or title words; the current role when it names none. */
export function roleFor(roles: Role[], said: string): Role | undefined {
  const s = said.toLowerCase();
  if (s) {
    const hit = roles.find((r) => s.includes(r.company.toLowerCase()) || (r.title && s.includes(r.title.toLowerCase())));
    if (hit) return hit;
  }
  return roles.find((r) => !r.end);
}

/** The draft written onto an accomplishment. */
export function toAccomplishment(base: Accomplishment, d: WinDraft, roles: Role[]): Accomplishment {
  return {
    ...base,
    kind: d.kind,
    year: d.year ?? base.year,
    roleId: roleFor(roles, d.role)?.id ?? base.roleId,
    title: d.title || base.title || 'Untitled',
    situation: d.situation,
    action: d.action,
    result: d.result,
    metric: d.metric,
    skills: d.skills,
    lanes: d.lanes,
    bullet: d.bullet,
  };
}
