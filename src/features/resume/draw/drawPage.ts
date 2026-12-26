// Turns a resume into marks on pages: the header, then each section that is not hidden.

import { hrefFor, leadOf } from '../model/sections.ts';
import type { Entry, Line, ResumePage, Section, TextLink } from '../model/types.ts';
import type { FontMeasure } from './measure.ts';
import type { Run } from './wrap.ts';
import { PAPER, writer, type Mark } from './writer.ts';

export interface Drawn {
  pages: Mark[][];
  w: number;
  h: number;
  /** How much of the last page's space the content uses, 0 to 1. */
  used: number;
}

type Writer = ReturnType<typeof writer>;
const filled = (l: Line[]) => l.filter((x) => x.text.trim());
/** Entries with something to show; one you just added takes no space until you write in it. */
const written = (list: Entry[]) => list.filter((e) => e.title.trim() || e.place.trim() || e.dates.trim() || filled(e.bullets).length || e.links.some((l) => l.text.trim()));
const linkRuns = (links: TextLink[], first = false): Run[] =>
  links.filter((l) => l.text.trim()).flatMap((l, i) => [...(first && !i ? [] : [{ text: ' | ' }]), { text: l.text.trim(), href: hrefFor(l.href) }]);

function entry(w: Writer, e: Entry, p: ResumePage) {
  const { datesRight, bulletGap } = p.style;
  const bullets = filled(e.bullets);
  w.room(w.lineH(p.style.size) * (bullets.length ? 2 : 1)); // a title never sits alone at the foot of a page
  const title: Run[] = [
    { text: e.title, bold: true },
    ...(e.place ? [{ text: `${e.title ? ' | ' : ''}${e.place}` }] : []),
    ...linkRuns(e.links, !e.title && !e.place),
    ...(e.dates && !datesRight ? [{ text: ` | ${e.dates}` }] : []),
  ];
  w.runs(title, { ragged: true, right: datesRight ? e.dates : '' });
  for (const b of bullets) (w.gap(bulletGap), w.bullet([{ text: b.text.trim() }]));
}

function body(w: Writer, s: Section, p: ResumePage) {
  if (s.kind === 'text') return w.runs([{ text: s.text.trim() }]);
  if (s.kind === 'entries') return written(s.entries).forEach((e, i) => (i && w.gap(p.style.sectionGap * 0.55), entry(w, e, p)));
  filled(s.lines).forEach((l, i) => {
    if (i) w.gap(p.style.bulletGap);
    const { lead, rest } = s.boldLead ? leadOf(l.text.trim()) : { lead: '', rest: l.text.trim() };
    const text = [...(lead ? [{ text: lead, bold: true }] : []), { text: rest }];
    if (s.dots) w.bullet(text);
    else w.runs(text);
  });
}

const isEmpty = (s: Section) => (s.kind === 'text' ? !s.text.trim() : s.kind === 'lines' ? !filled(s.lines).length : !written(s.entries).length);

export function drawPage(p: ResumePage, font: FontMeasure): Drawn {
  const { style } = p;
  const w = writer(style, font);
  const center = style.align === 'center';
  const name = p.name.trim() || 'Your name';
  w.runs([{ text: style.upperName ? name.toUpperCase() : name, bold: true }], { size: style.nameSize, center, ragged: true });
  if (p.contact.length) (w.gap(1), w.runs(linkRuns(p.contact, true), { size: Math.max(8, style.size - 0.5), center, ragged: true }));
  for (const s of p.sections) {
    if (s.hidden || isEmpty(s)) continue;
    w.gap(style.sectionGap);
    w.room(w.lineH(style.size) * 3);
    if (s.heading.trim()) {
      w.runs([{ text: s.heading.trim().toUpperCase(), bold: true }], { size: style.size + 1, ragged: true });
      if (style.headingRule) (w.gap(1), w.rule());
      w.gap(3);
    }
    body(w, s, p);
  }
  const { w: W, h } = PAPER[style.paper];
  return { pages: w.pages, w: W, h, used: (w.bottom() - style.marginTop) / (h - style.marginTop - style.marginBottom) };
}
