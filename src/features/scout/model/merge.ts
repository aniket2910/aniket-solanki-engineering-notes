// Bringing a run's results into the saved jobs: what is new, what changed and what has closed.

import { boardFromUrl, boardId, boardsOf, type Board } from './boards.ts';
import type { Lead, ScoutDoc, ScoutRun } from './types.ts';

type Edit = (d: ScoutDoc) => ScoutDoc;

const MAX_LEADS = 400;

/** `now`, with anything it does not know taken from `was`: a job board never lists the rating. */
export function fillIn(now: Lead, was: Lead): Lead {
  // Pay stated in a posting is never replaced by an estimate.
  const paid = (now.salaryMin ?? now.salaryMax) !== undefined && (now.payStated || !was.payStated) ? now : was;
  const rated = now.rating !== undefined ? now : was;
  const steady = now.stability ? now : was;
  return {
    ...now,
    link: was.link === 'live' && was.seenOn === now.seenOn ? 'live' : now.link,
    workMode: now.workMode ?? was.workMode,
    companyType: now.companyType ?? was.companyType,
    salaryMin: paid.salaryMin,
    salaryMax: paid.salaryMax,
    payStated: paid.payStated,
    paySource: paid.paySource,
    rating: rated.rating,
    ratingSource: rated.ratingSource,
    stability: steady.stability,
    stabilityNote: steady.stabilityNote,
    culture: now.culture || was.culture,
    cultureMet: now.cultureMet.length ? now.cultureMet : was.cultureMet,
    minYears: now.minYears ?? was.minYears,
    mustHaves: { ...was.mustHaves, ...now.mustHaves },
    dealBreakers: { ...was.dealBreakers, ...now.dealBreakers },
    why: now.why || was.why,
    concern: now.concern || was.concern,
    postedOn: now.postedOn ?? was.postedOn,
    board: now.board ?? was.board,
    source: now.board ? undefined : (now.source ?? was.source),
  };
}

/** Companies a search found on a board this app can read, so the next run reads them directly. */
function newBoards(d: ScoutDoc, leads: Lead[]): Board[] {
  const known = new Set([...boardsOf(d.boards, []).map(boardId), ...d.removed]);
  return leads.flatMap((l) => {
    const b = l.link === 'live' ? boardFromUrl(l.url) : undefined;
    if (!b || known.has(boardId(b))) return [];
    known.add(boardId(b));
    return [{ ...b, name: l.company, type: l.companyType }];
  });
}

/** The same job seen again: your choices stay, a closed one is open again, and a pay change is noted. */
function refresh(l: Lead, was: Lead, day: string): Lead {
  const now = fillIn(l, was);
  const changed = was.payStated && now.payStated && (was.salaryMin !== now.salaryMin || was.salaryMax !== now.salaryMax);
  const payWas = changed ? { min: was.salaryMin, max: was.salaryMax, on: day } : was.payWas;
  return { ...now, id: was.id, foundOn: was.foundOn, foundRun: was.foundRun, status: was.status, hiddenFor: was.hiddenFor, appId: was.appId, closedOn: undefined, payWas };
}

/**
 * Adds what a run found. An opening already here is refreshed but keeps your choice (saved, hidden)
 * and the day it was first found. Safe to repeat with the same run, so results can arrive in parts.
 */
export const mergeRun = (run: ScoutRun): Edit => (d) => {
  const old = new Map(d.leads.map((l) => [l.id, l]));
  const byUrl = new Map(d.leads.map((l) => [l.url, l]));
  const next = new Map(old);
  for (const l of run.leads) {
    const was = old.get(l.id) ?? byUrl.get(l.url);
    next.set(was?.id ?? l.id, was ? refresh(l, was, run.day) : { ...l, foundRun: run.id });
  }
  const added = next.size - old.size;
  const paid = [...next.values()].filter((l) => l.payWas && l.payWas !== old.get(l.id)?.payWas).length;
  let closed = 0;
  for (const id of run.open) if (next.has(id)) next.set(id, { ...next.get(id)!, seenOn: run.day, link: 'live', closedOn: undefined });
  for (const id of run.closed) {
    const l = next.get(id);
    if (!l || l.closedOn) continue;
    next.set(id, { ...l, closedOn: run.day });
    closed++;
  }
  const before = d.runs.find((r) => r.id === run.id);
  const note = { id: run.id, at: run.startedAt, by: run.by, found: run.leads.length, fresh: (before?.fresh ?? 0) + added, closed: (before?.closed ?? 0) + closed, paid: (before?.paid ?? 0) + paid, rev: run.rev };
  // Newest first; what you saved or hid is never dropped, so a hidden opening cannot come back.
  const all = [...next.values()].sort((a, b) => b.seenOn.localeCompare(a.seenOn));
  const kept = all.filter((l, i) => i < MAX_LEADS || l.status !== 'new');
  return { ...d, boards: [...d.boards, ...newBoards(d, run.leads)], leads: kept, runs: [note, ...d.runs.filter((r) => r.id !== run.id)].slice(0, 60) };
};
