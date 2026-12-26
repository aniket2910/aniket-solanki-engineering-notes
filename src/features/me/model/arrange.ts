// Which bullets sit under which role on the resume being built, and in what order. Nothing here
// changes your saved experience.

import type { Accomplishment, Role } from '../../tracker/model/journalTypes.ts';

/** A bullet moved to another role for this resume: accomplishment id → role id. */
export type Placement = Record<string, string>;

/** The role a bullet sits under on this resume: where you moved it, else where it happened. */
export const roleOf = (a: Accomplishment, moved: Placement) => moved[a.id] ?? a.roleId ?? '';

// The experience arranger is one list of role headers and bullets; a bullet belongs to the header
// above it. Dragging a bullet past a header moves it to that role.
const ROLE = 'role:';
const ACC = 'acc:';
export const isRoleKey = (k: string) => k.startsWith(ROLE);
export const idOf = (k: string) => k.slice(k.indexOf(':') + 1);

/** Roles newest first (every role, so you can drop into an empty one), each followed by its picked bullets. */
export function arrangeKeys(roles: Role[], accs: Accomplishment[], picked: string[], moved: Placement): string[] {
  const sorted = [...roles].sort((a, b) => b.start.localeCompare(a.start));
  const chosen = picked.map((id) => accs.find((a) => a.id === id)).filter((a): a is Accomplishment => !!a);
  const known = new Set(sorted.map((r) => r.id));
  const loose = chosen.filter((a) => !known.has(roleOf(a, moved)));
  return [
    ...sorted.flatMap((r) => [ROLE + r.id, ...chosen.filter((a) => roleOf(a, moved) === r.id).map((a) => ACC + a.id)]),
    ...(loose.length ? [ROLE, ...loose.map((a) => ACC + a.id)] : []),
  ];
}

/** Reads the list back: the bullet order, and each bullet's role (a bullet above every header joins the first role). */
export function fromKeys(keys: string[], accs: Accomplishment[], moved: Placement): { picked: string[]; placement: Placement } {
  const firstRole = keys.find(isRoleKey);
  let role = firstRole ? idOf(firstRole) : '';
  const picked: string[] = [];
  const placement: Placement = { ...moved };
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
