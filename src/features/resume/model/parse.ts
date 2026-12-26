// Reads a stored resume, filling in what is missing. Lines may be plain strings (handy in a file
// you write by hand); they get an id here.

import { newId } from '../../tracker/model/empty.ts';
import { parseStyle } from './style.ts';
import type { Entry, Line, ResumePage, Section, TextLink } from './types.ts';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const id = (o: Obj) => str(o.id) || newId();
const list = <T>(v: unknown, make: (o: Obj) => T): T[] => (Array.isArray(v) ? v.filter(isObj).map(make) : []);

const lines = (v: unknown): Line[] =>
  Array.isArray(v) ? v.flatMap((x) => (typeof x === 'string' ? [{ id: newId(), text: x }] : isObj(x) ? [{ id: id(x), text: str(x.text) }] : [])) : [];
const link = (o: Obj): TextLink => ({ id: id(o), text: str(o.text), href: str(o.href) });
const entry = (o: Obj): Entry => ({ id: id(o), title: str(o.title), place: str(o.place), dates: str(o.dates), links: list(o.links, link), bullets: lines(o.bullets) });
const section = (o: Obj): Section => ({
  id: id(o),
  kind: o.kind === 'text' || o.kind === 'entries' ? o.kind : 'lines',
  heading: str(o.heading),
  hidden: o.hidden === true,
  text: str(o.text),
  entries: list(o.entries, entry),
  lines: lines(o.lines),
  dots: o.dots !== false,
  boldLead: o.boldLead !== false,
});

/** Undefined when there is no resume stored. */
export function parsePage(v: unknown): ResumePage | undefined {
  if (!isObj(v) || !Array.isArray(v.sections)) return undefined;
  return { name: str(v.name), contact: list(v.contact, link), sections: list(v.sections, section), style: parseStyle(isObj(v.style) ? v.style : {}) };
}

/** A copy that can be edited apart from the original. */
export const copyPage = (p: ResumePage): ResumePage => structuredClone(p);
