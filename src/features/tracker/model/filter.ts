import { assessFit } from './fit.ts';
import { STAGES } from './status.ts';
import type { Application, Target, TrackerFilter } from './types.ts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-03" for an application applied in March 2026; created date when it was never applied. */
export const monthOf = (a: Application) => (a.appliedOn ?? a.createdAt).slice(0, 7);
export const monthLabel = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;

export function applyFilter(apps: Application[], targets: Target[], f: TrackerFilter): Application[] {
  const stage = STAGES.find((s) => s.id === f.stage) ?? STAGES[0];
  const q = f.query.trim().toLowerCase();
  const byId = new Map(targets.map((t) => [t.id, t]));
  return apps.filter((a) => {
    if (!stage.match(a.status)) return false;
    if (f.targetId !== 'all' && (a.targetId ?? 'none') !== f.targetId) return false;
    if (f.source !== 'all' && a.source !== f.source) return false;
    if (f.month !== 'all' && monthOf(a) !== f.month) return false;
    if (f.fit !== 'all' && (assessFit(a.targetId ? byId.get(a.targetId) : undefined, a).fit ?? 'unknown') !== f.fit) return false;
    return !q || `${a.company} ${a.role} ${a.notes}`.toLowerCase().includes(q);
  });
}

export const isFiltered = (f: TrackerFilter) =>
  f.stage !== 'all' || f.targetId !== 'all' || f.fit !== 'all' || f.month !== 'all' || f.source !== 'all' || f.query !== '';

/** Months that have at least one application, newest first. */
export const monthsIn = (apps: Application[]) => [...new Set(apps.map(monthOf))].sort().reverse();

/** Newest activity first: the thing you touched last is the thing you want next. */
export const byRecent = (a: Application, b: Application) => b.updatedAt.localeCompare(a.updatedAt);
