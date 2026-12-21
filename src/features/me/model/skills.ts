// Skills as groups ("Frontend" → React, Next.js), stored as the resume lines they print as:
// "Frontend: React, Next.js". The line format keeps older data and the tailor prompt working.

import { skillParts } from './resumeText.ts';

export interface SkillGroup {
  label: string;
  items: string[];
}

/** Common headings, offered when you add a group. */
export const SUGGESTED = ['Languages', 'Frontend', 'Backend', 'Architecture', 'Data & Storage', 'Cloud & DevOps', 'Testing', 'AI', 'Currently learning'];

/** Splits on commas that are not inside brackets: "AWS (S3, EKS), Docker" → ["AWS (S3, EKS)", "Docker"]. */
export function splitItems(items: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of items) {
    if (ch === '(' || ch === '[') depth++;
    if ((ch === ')' || ch === ']') && depth > 0) depth--;
    if (ch === ',' && depth === 0) (out.push(cur), (cur = ''));
    else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim()).filter(Boolean);
}

export function toGroups(lines: string[]): SkillGroup[] {
  return lines.map((line) => {
    const { label, items } = skillParts(line);
    return { label, items: splitItems(items) };
  });
}

/** Back to lines; groups with no items are dropped. */
export const toLines = (groups: SkillGroup[]) =>
  groups.filter((g) => g.items.length).map((g) => (g.label.trim() ? `${g.label.trim()}: ${g.items.join(', ')}` : g.items.join(', ')));

/** The next suggested heading you have not used yet. */
export const nextLabel = (groups: SkillGroup[]) => SUGGESTED.find((s) => !groups.some((g) => g.label.toLowerCase() === s.toLowerCase())) ?? '';
