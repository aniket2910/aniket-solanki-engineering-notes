// Building blocks for the editor: empty sections, entries and lines, and small list edits.

import { newId } from '../../tracker/model/empty.ts';
import type { Entry, Line, Section, SectionKind, TextLink } from './types.ts';

export const line = (text = ''): Line => ({ id: newId(), text });
export const textLink = (text = '', href = ''): TextLink => ({ id: newId(), text, href });
export const entry = (patch: Partial<Entry> = {}): Entry => ({ id: newId(), title: '', place: '', dates: '', links: [], bullets: [], ...patch });
export const section = (kind: SectionKind, heading: string, patch: Partial<Section> = {}): Section => ({
  id: newId(),
  kind,
  heading,
  hidden: false,
  text: '',
  entries: [],
  lines: [],
  dots: true,
  boldLead: true,
  ...patch,
});

/** What "Add a section" offers. The last ones are empty shapes for anything else. */
export const NEW_SECTIONS: { label: string; make: () => Section }[] = [
  { label: 'Summary', make: () => section('text', 'Summary') },
  { label: 'Experience', make: () => section('entries', 'Experience', { entries: [entry({ bullets: [line()] })] }) },
  { label: 'Projects', make: () => section('entries', 'Projects', { entries: [entry({ bullets: [line()] })] }) },
  { label: 'Skills', make: () => section('lines', 'Skills', { dots: false, lines: [line()] }) },
  { label: 'Achievements', make: () => section('lines', 'Achievements', { lines: [line()] }) },
  { label: 'Education', make: () => section('lines', 'Education', { lines: [line()] }) },
  { label: 'Certifications', make: () => section('lines', 'Certifications', { lines: [line()] }) },
  { label: 'Custom list', make: () => section('lines', 'New section', { lines: [line()] }) },
  { label: 'Custom entries', make: () => section('entries', 'New section', { entries: [entry({ bullets: [line()] })] }) },
];

type Item = { id: string };
export const patchIn = <T extends Item>(list: T[], id: string, patch: Partial<T>) => list.map((x) => (x.id === id ? { ...x, ...patch } : x));
export const without = <T extends Item>(list: T[], id: string) => list.filter((x) => x.id !== id);
export const inOrder = <T extends Item>(list: T[], ids: string[]) => ids.map((id) => list.find((x) => x.id === id)).filter((x): x is T => !!x);

/** The clickable form of what was typed: "github.com/you", "a@b.com" and phone numbers all work. Unsafe schemes give none. */
export function hrefFor(typed: string): string | undefined {
  const s = typed.trim();
  if (!s) return undefined;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(s)) return s;
  if (/^[^\s/@]+@[^\s/@]+$/.test(s)) return `mailto:${s}`;
  if (/^\+?[\d\s()-]{7,}$/.test(s)) return `tel:${s.replace(/[^\d+]/g, '')}`;
  return /^[a-z][a-z\d+.-]*:/i.test(s) && !/^[\w.-]+:\d/.test(s) ? undefined : `https://${s}`;
}

/** A line split into its bold lead ("Backend:") and the rest. */
export function leadOf(text: string): { lead: string; rest: string } {
  const m = /^(.{1,90}?)(: | \| )/.exec(text);
  if (!m) return { lead: '', rest: text };
  const cut = m[2] === ': ' ? m[1].length + 1 : m[1].length;
  return { lead: text.slice(0, cut), rest: text.slice(cut) };
}
