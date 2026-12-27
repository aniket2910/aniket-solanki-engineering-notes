// Which steps get a dot and which get a name, so that a zoomed-out line stays readable.

import type { Point } from '../model/line';

type Scale = (n: number) => number;
const MAJOR = new Set<Point['kind']>(['education', 'role', 'promotion', 'award', 'bonus', 'certification']);
const NAMED: Point['kind'][] = ['promotion', 'role', 'education'];

/** The big moments always show. The rest join when there is room for them. */
export function markersFor(points: Point[], x: Scale): Point[] {
  const out = points.filter((p) => MAJOR.has(p.kind));
  for (const p of points) if (!MAJOR.has(p.kind) && out.every((o) => Math.abs(x(o.day) - x(p.day)) >= 10)) out.push(p);
  return out;
}

const LETTER = 6.6;
const short = (s: string) => (s.length > 28 ? `${s.slice(0, 27).trimEnd()}…` : s);

/** Names sit above and to the left of their step, where a rising line leaves space. One that would overlap is left out. */
export function labelsFor(points: Point[], x: Scale, y: Scale, left: number) {
  const out: { id: string; text: string; x: number; y: number; anchor: 'start' | 'end'; from: number; to: number }[] = [];
  const order = [...points].filter((p) => NAMED.includes(p.kind) && p.points > 0).sort((a, b) => NAMED.indexOf(a.kind) - NAMED.indexOf(b.kind));
  for (const p of order) {
    const text = short(p.title);
    const width = text.length * LETTER;
    const before = x(p.day) - 8 - width >= left;
    if (!before && points[0] !== p) continue;
    const at = before ? x(p.day) - 8 : x(p.day) + 10;
    const box = { from: before ? at - width : at, to: before ? at : at + width, y: before ? y(p.total) - 8 : y(p.total) + 18 };
    if (out.some((o) => o.from < box.to + 8 && box.from < o.to + 8 && Math.abs(o.y - box.y) < 18)) continue;
    out.push({ id: p.id, text, x: at, anchor: before ? 'end' : 'start', ...box });
  }
  return out;
}
