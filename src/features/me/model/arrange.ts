// How one resume is arranged, apart from your saved data: which bullets sit under which role and in
// what order, which skill groups show and in what order, and which header items show. Nothing here
// changes your experience or skills; a resume for one company can differ from the next.

import { hrefOf } from './links.ts';
import { skillParts } from './resumeText.ts';
import type { Accomplishment, Profile, Role } from '../../tracker/model/journalTypes.ts';

export interface Layout {
  /** A bullet moved to another role for this resume: accomplishment id → role id. */
  placement: Record<string, string>;
  /** Skill groups to show, by label, in order. Null shows every group in the Skills tab's order. */
  skills: string[] | null;
  /** Header items to show, by key, in order. Null shows them all. */
  contact: string[] | null;
}

export const emptyLayout = (): Layout => ({ placement: {}, skills: null, contact: null });

/** The role a bullet sits under on this resume: where you moved it, else where it happened. */
export const roleOf = (a: Accomplishment, l: Layout) => l.placement[a.id] ?? a.roleId ?? '';

// The experience arranger is one list of role headers and bullets; a bullet belongs to the header
// above it. Dragging a bullet past a header moves it to that role.
const ROLE = 'role:';
const ACC = 'acc:';
export const isRoleKey = (k: string) => k.startsWith(ROLE);
export const idOf = (k: string) => k.slice(k.indexOf(':') + 1);

/** Roles newest first (every role, so you can drop into an empty one), each followed by its picked bullets. */
export function arrangeKeys(roles: Role[], accs: Accomplishment[], picked: string[], l: Layout): string[] {
  const sorted = [...roles].sort((a, b) => b.start.localeCompare(a.start));
  const chosen = picked.map((id) => accs.find((a) => a.id === id)).filter((a): a is Accomplishment => !!a);
  const known = new Set(sorted.map((r) => r.id));
  const loose = chosen.filter((a) => !known.has(roleOf(a, l)));
  return [
    ...sorted.flatMap((r) => [ROLE + r.id, ...chosen.filter((a) => roleOf(a, l) === r.id).map((a) => ACC + a.id)]),
    ...(loose.length ? [ROLE, ...loose.map((a) => ACC + a.id)] : []),
  ];
}

/** Reads the list back: the bullet order, and each bullet's role (a bullet above every header joins the first role). */
export function fromKeys(keys: string[], accs: Accomplishment[], l: Layout): { picked: string[]; placement: Record<string, string> } {
  const firstRole = keys.find(isRoleKey);
  let role = firstRole ? idOf(firstRole) : '';
  const picked: string[] = [];
  const placement: Record<string, string> = { ...l.placement };
  for (const k of keys) {
    if (isRoleKey(k)) {
      role = idOf(k);
      continue;
    }
    const id = idOf(k);
    picked.push(id);
    const home = accs.find((a) => a.id === id)?.roleId ?? '';
    if (role && role !== home) placement[id] = role;
    else delete placement[id];
  }
  return { picked, placement };
}

/** The label a skills line is chosen by (the whole line when it has no label). */
export const skillKey = (line: string) => skillParts(line).label || line;

/** Your skill lines filtered and ordered for this resume. */
export function chosenSkills(lines: string[], l: Layout): string[] {
  if (!l.skills) return lines;
  return l.skills.map((k) => lines.find((line) => skillKey(line) === k)).filter((x): x is string => !!x);
}

export interface HeaderItem {
  key: string;
  text: string;
  href?: string;
  /** What it is, for the arranger: Email, Phone, Location or Link. */
  kind: string;
}

/** Every item the header can show, in the default order: email, phone, links, location. */
export function headerItems(p: Profile): HeaderItem[] {
  return [
    ...(p.email ? [{ key: 'email', text: p.email, href: `mailto:${p.email}`, kind: 'Email' }] : []),
    ...(p.phone ? [{ key: 'phone', text: p.phone, href: `tel:${p.phone.replace(/[^\d+]/g, '')}`, kind: 'Phone' }] : []),
    ...p.links.map((k) => ({ key: `link:${k.url}`, text: k.label, href: hrefOf(k.url), kind: 'Link' })),
    ...(p.location ? [{ key: 'location', text: p.location, kind: 'Location' }] : []),
  ];
}

/** The header items filtered and ordered for this resume. */
export function chosenHeader(p: Profile, l: Layout): HeaderItem[] {
  const all = headerItems(p);
  if (!l.contact) return all;
  return l.contact.map((k) => all.find((i) => i.key === k)).filter((x): x is HeaderItem => !!x);
}

/** Adds or removes one key from an ordered selection; null means "all of `every`". */
export function toggleKey(sel: string[] | null, every: string[], key: string): string[] {
  const cur = sel ?? every;
  return cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key];
}
