import { hrefFor } from './sections.ts';
import type { ResumePage, Section, TextLink } from './types.ts';

const address = (l: TextLink) => {
  const href = hrefFor(l.href);
  return !href || /^(mailto|tel):/.test(href) || href.endsWith(l.text) ? l.text : `${l.text}: ${href}`;
};

function body(s: Section): string[] {
  if (s.kind === 'text') return s.text ? [s.text] : [];
  if (s.kind === 'lines') return s.lines.filter((l) => l.text.trim()).map((l) => (s.dots ? `- ${l.text}` : l.text));
  return s.entries.flatMap((e) => [
    [e.title, e.place, e.dates, ...e.links.map(address)].filter(Boolean).join(' | '),
    ...e.bullets.filter((b) => b.text.trim()).map((b) => `- ${b.text}`),
  ]);
}

/** The resume as plain text, for pasting into a form or a doc. */
export function plainText(p: ResumePage): string {
  const parts = p.sections.filter((s) => !s.hidden).map((s) => [s.heading.toUpperCase(), ...body(s)].join('\n'));
  return [[p.name, p.contact.map(address).join(' | ')].join('\n'), ...parts].join('\n\n').trim();
}
