// How each template writes the pieces of a resume as text. Shared by the preview and the PDF so the
// two always say the same thing.

import type { ResumeTemplate } from './templates.ts';

/** A line split into a bold lead and the rest. `lead` is empty when there is none. */
export interface Parts {
  lead: string;
  rest: string;
}

/** A skills line "Frontend: React, Next.js" split into its label and items, so the label can be bold. */
export function skillParts(line: string): { label: string; items: string } {
  const i = line.indexOf(':');
  return i > 0 && i < 40 ? { label: line.slice(0, i).trim(), items: line.slice(i + 1).trim() } : { label: '', items: line };
}

/** "City College | B.Sc. | 2020" → lead "City College", rest " | B.Sc. | 2020". */
export function educationParts(line: string, t: ResumeTemplate): Parts {
  const i = line.indexOf(' | ');
  return t.leadBold && i > 0 ? { lead: line.slice(0, i), rest: line.slice(i) } : { lead: '', rest: line };
}

/** "Team Award (Q1 2025): Recognized for…" → lead "Team Award (Q1 2025):", rest " Recognized for…". */
export function achievementParts(line: string, t: ResumeTemplate): Parts {
  const i = line.indexOf(': ');
  return t.leadBold && i > 0 && i < 90 ? { lead: line.slice(0, i + 1), rest: line.slice(i + 1) } : { lead: '', rest: line };
}

const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2021-03" → "March 2021" (or "Mar 2021" when short). Anything else is kept as written. */
export function monthYear(ym: string, short = false): string {
  if (!/^\d{4}-\d{2}$/.test(ym)) return ym;
  const m = LONG[Number(ym.slice(5)) - 1];
  return `${short ? m.slice(0, 3) : m} ${ym.slice(0, 4)}`;
}

/** A role's dates in the template's style; no end means it is the current job. */
export function datesOf(start: string, end: string | undefined, t: ResumeTemplate): string {
  const short = t.dates === 'short';
  return `${monthYear(start, short)}${short ? ' - ' : ' to '}${end ? monthYear(end, short) : 'Present'}`;
}

type RoleBits = {
  title: string;
  company: string;
  location: string;
  start: string;
  end?: string;
};

/** The role's line, or for `split` its left part (the dates go on the right). */
export function roleText(r: RoleBits, t: ResumeTemplate): string {
  if (t.roleLine === 'split') return [r.title, r.company, r.location].filter(Boolean).join(', ');
  const place = [r.company, r.location].filter(Boolean).join(t.roleLine === 'pipe' ? ' – ' : ', ');
  return [r.title, place, datesOf(r.start, r.end, t)].filter(Boolean).join(' | ');
}
