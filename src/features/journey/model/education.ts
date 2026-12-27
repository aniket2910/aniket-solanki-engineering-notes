// Education lines in your profile, read as steps on the line.

import { iso, POINTS, type Step } from './steps.ts';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** "School | Degree | Aug 2016 - 2020": the first year starts it, the second one finishes it. */
export function educationSteps(lines: string[], today: string): Step[] {
  return lines.flatMap((line, i) => {
    const dates = [...line.matchAll(/(?:\b([A-Za-z]{3})[a-z]*\.?\s+)?\b((?:19|20)\d{2})\b/g)].map((m) => ({ year: Number(m[2]), month: MONTHS.indexOf(m[1]?.toLowerCase() ?? '') + 1 }));
    if (!dates.length) return [];
    const [school = '', degree = ''] = line.split('|').map((x) => x.trim());
    const name = degree && !/\d{4}/.test(degree) ? degree : school;
    const at = (d: (typeof dates)[number], end: boolean): Pick<Step, 'on' | 'exact'> => ({ on: iso(d.year, d.month || (end ? 6 : 7)), exact: d.month > 0 });
    const open = dates.length < 2 && /now|present/i.test(line);
    const out: Step[] = [];
    if (dates.length > 1 || open) out.push({ ...at(dates[0], false), id: `edu-${i}-start`, kind: 'education', title: `Started ${name}`, detail: school, points: 0, why: 'A start, 0 points' });
    if (!open) out.push({ ...at(dates.at(-1)!, true), id: `edu-${i}-end`, kind: 'education', title: `Finished ${name}`, detail: school, points: POINTS.education, why: `Education ${POINTS.education}` });
    return out.filter((s) => s.on <= today);
  });
}
