// I21: the one-page resume as a document: your details, one summary, experience by role with the
// bullets you picked in your order, then skills, education and achievements. Plain sections only.

import { isAchievement, WIN_KIND } from './lanes.ts';
import { chosenHeader, chosenSkills, emptyLayout, roleOf, type Layout } from '../../me/model/arrange.ts';
import { monthYear } from '../../me/model/resumeText.ts';
import { bulletOf } from './resume.ts';
import type { Accomplishment, Lane, Profile, Role } from './journalTypes.ts';

export interface DocRole {
  title: string;
  company: string;
  location: string;
  heading: string;
  dates: string;
  /** "2021-03"; templates write the dates in their own style from these. */
  start: string;
  end?: string;
  bullets: string[];
}

/** One item of the contact line; links carry where they point. */
export interface Contact {
  text: string;
  href?: string;
}

export interface ResumeDoc {
  name: string;
  contact: Contact[];
  summary: string;
  roles: DocRole[];
  /** Picked bullets with no role, under "Selected work". */
  other: string[];
  skills: string[];
  education: string[];
  achievements: string[];
}

export { monthYear };

/** `layout` arranges this one resume: bullets moved between roles, and which skills and header items show. */
export function resumeDoc(p: Profile, roles: Role[], accs: Accomplishment[], picked: string[], lane: Lane, summary?: string, layout: Layout = emptyLayout()): ResumeDoc {
  const chosen = picked.map((id) => accs.find((a) => a.id === id)).filter((a): a is Accomplishment => !!a && !isAchievement(a.kind));
  const byRole = roles
    .map((r) => ({
      title: r.title,
      company: r.company,
      location: r.location,
      heading: [r.title, r.company, r.location].filter(Boolean).join(', '),
      dates: `${monthYear(r.start)} to ${r.end ? monthYear(r.end) : 'Present'}`,
      bullets: chosen.filter((a) => roleOf(a, layout) === r.id).map(bulletOf),
      start: r.start,
      end: r.end || undefined,
    }))
    .filter((r) => r.bullets.length)
    .sort((a, b) => b.start.localeCompare(a.start));
  // A promotion already shows as two roles at one company, so it is not repeated under Achievements.
  // A title that already says when (like "Team Award (Q1 2025)") is not given the year again.
  const achievements = accs
    .filter((a) => isAchievement(a.kind) && a.kind !== 'promotion')
    .sort((a, b) => b.year - a.year)
    .map((a) => `${a.title}${a.title.includes(String(a.year)) ? '' : ` (${WIN_KIND[a.kind]}, ${a.year})`}${a.result ? `: ${a.result.replace(/\.$/, '')}.` : ''}`);
  return {
    name: p.name,
    contact: chosenHeader(p, layout).map(({ text, href }) => ({ text, href })),
    summary: summary || p.summaries[lane] || p.summaries.fullstack || Object.values(p.summaries)[0] || '',
    roles: byRole,
    other: chosen.filter((a) => !roles.some((r) => r.id === roleOf(a, layout))).map(bulletOf),
    skills: chosenSkills(p.skills, layout),
    education: p.education,
    achievements,
  };
}

/** The document as plain text, for pasting into a form or a doc. */
export function docText(d: ResumeDoc): string {
  const part = (title: string, lines: string[]) => (lines.length ? `\n${title.toUpperCase()}\n${lines.join('\n')}` : '');
  return [
    d.name,
    d.contact.map((c) => (c.href && !c.href.startsWith('mailto:') ? `${c.text}: ${c.href}` : c.text)).join(' | '),
    part('Summary', d.summary ? [d.summary] : []),
    part('Experience', d.roles.flatMap((r) => [`${r.heading} (${r.dates})`, ...r.bullets.map((b) => `- ${b}`)])),
    part('Selected work', d.other.map((b) => `- ${b}`)),
    part('Skills', d.skills),
    part('Education', d.education),
    part('Achievements', d.achievements.map((a) => `- ${a}`)),
  ]
    .filter(Boolean)
    .join('\n')
    .trim();
}
