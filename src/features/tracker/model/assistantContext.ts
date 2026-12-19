// I23 in small: what the assistant is shown about your data. Not the whole file, just one short
// line per application, numbered so the model can point at one with "#n" (I11).

import { STATUS } from './status.ts';
import type { Application, TrackerData } from './types.ts';

export type Context = { apps: string; targets: string; refs: string[] };

const MAX = 40;

/** Open applications first, then the most recently touched; at most 40 lines. */
export function contextFor(d: TrackerData, year: number): Context {
  const open = (a: Application) => (STATUS[a.status].closed ? 1 : 0);
  const picked = [...d.applications].sort((a, b) => open(a) - open(b) || b.updatedAt.localeCompare(a.updatedAt)).slice(0, MAX);
  const line = (a: Application, i: number) =>
    [`#${i + 1} ${a.company}`, a.role, STATUS[a.status].label, a.appliedOn && `applied ${a.appliedOn}`, a.nextAction && `next: ${a.nextAction}`].filter(Boolean).join(' · ');
  const targets = d.targets.filter((t) => t.year === year).map((t) => t.title).filter(Boolean);
  return { apps: picked.map(line).join('\n'), targets: targets.join(', '), refs: picked.map((a) => a.id) };
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

export type Found = { app: Application } | { candidates: Application[] } | { none: true };

/** "#3", "Northwind", or "Northwind Labs, the platform role": one match, several, or none. */
export function findApp(d: TrackerData, refs: string[], match: string): Found {
  const ref = /^#(\d+)$/.exec(match.trim());
  if (ref) {
    const app = d.applications.find((a) => a.id === refs[Number(ref[1]) - 1]);
    return app ? { app } : { none: true };
  }
  const q = norm(match);
  if (!q) return { none: true };
  const byCompany = d.applications.filter((a) => {
    const c = norm(a.company);
    return c && (q.includes(c) || c.includes(q.split(' ')[0]));
  });
  if (byCompany.length <= 1) return byCompany[0] ? { app: byCompany[0] } : { none: true };
  const byRole = byCompany.filter((a) => a.role && norm(a.role).split(' ').some((w) => w.length > 2 && q.includes(w)));
  if (byRole.length === 1) return { app: byRole[0] };
  const open = byCompany.filter((a) => !STATUS[a.status].closed);
  return open.length === 1 ? { app: open[0] } : { candidates: byCompany };
}
