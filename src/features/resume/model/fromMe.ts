// A new resume, filled in from what Me already knows: your header, summary, roles with the bullets
// you picked, skills, education, and awards under Achievements. From there you edit it freely.

import { roleOf, type Placement } from '../../me/model/arrange.ts';
import { datesOf } from '../../me/model/resumeText.ts';
import type { Accomplishment, Lane } from '../../tracker/model/journalTypes.ts';
import { isAchievement, WIN_KIND } from '../../tracker/model/lanes.ts';
import { bulletOf } from '../../tracker/model/resume.ts';
import type { TrackerData } from '../../tracker/model/types.ts';
import { entry, line, section, textLink } from './sections.ts';
import { presetStyle } from './style.ts';
import type { ResumePage, Section, TextLink } from './types.ts';

type Me = Pick<TrackerData, 'profile' | 'roles' | 'accomplishments'>;
type Choice = { picked: string[]; lane: Lane; summary?: string; placement?: Placement };

/** An award as one line. A title that already says when is not given the year again. */
export function awardLine(a: Accomplishment): string {
  const when = a.title.includes(String(a.year)) ? '' : ` (${WIN_KIND[a.kind]}, ${a.year})`;
  return `${a.title}${when}${a.result ? `: ${a.result.replace(/\.$/, '')}.` : ''}`;
}

const contactOf = ({ profile: p }: Me): TextLink[] => [
  ...(p.email ? [textLink(p.email, `mailto:${p.email}`)] : []),
  ...(p.phone ? [textLink(p.phone, `tel:${p.phone.replace(/[^\d+]/g, '')}`)] : []),
  ...p.links.map((l) => textLink(l.label, l.url)),
  ...(p.location ? [textLink(p.location)] : []),
];

function experience(me: Me, { picked, placement = {} }: Choice): Section {
  const chosen = picked.map((id) => me.accomplishments.find((a) => a.id === id)).filter((a): a is Accomplishment => !!a && !isAchievement(a.kind));
  const bulletsOf = (list: Accomplishment[]) => list.map((a) => line(bulletOf(a)));
  const entries = [...me.roles]
    .sort((a, b) => b.start.localeCompare(a.start))
    .map((r) => entry({ title: r.title, place: [r.company, r.location].filter(Boolean).join(', '), dates: datesOf(r.start, r.end), bullets: bulletsOf(chosen.filter((a) => roleOf(a, placement) === r.id)) }));
  const loose = chosen.filter((a) => !me.roles.some((r) => r.id === roleOf(a, placement)));
  if (loose.length) entries.push(entry({ title: 'Selected work', bullets: bulletsOf(loose) }));
  return section('entries', 'Experience', { entries });
}

export function resumeFromMe(me: Me, choice: Choice): ResumePage {
  const { profile: p } = me;
  const awards = me.accomplishments.filter((a) => isAchievement(a.kind) && a.kind !== 'promotion').sort((a, b) => b.year - a.year);
  const summary = choice.summary || p.summaries[choice.lane] || p.summaries.fullstack || Object.values(p.summaries)[0] || '';
  return {
    name: p.name,
    contact: contactOf(me),
    sections: [
      section('text', 'Summary', { text: summary }),
      experience(me, choice),
      section('entries', 'Projects'),
      section('lines', 'Skills', { dots: false, lines: p.skills.map(line) }),
      section('lines', 'Education', { lines: p.education.map(line) }),
      section('lines', 'Achievements', { lines: awards.map((a) => line(awardLine(a))) }),
    ],
    style: presetStyle('traditional'),
  };
}
