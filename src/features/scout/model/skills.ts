// Comparing skill names: "NodeJS", "Node" and "Node.js" are one skill, however a posting spells it.

import { splitItems, toGroups } from '../../me/model/skills.ts';

const ALIAS: Record<string, string> = {
  ts: 'typescript',
  js: 'javascript',
  postgres: 'postgresql',
  k8s: 'kubernetes',
  rest: 'rest api',
  restful: 'rest api',
  'amazon web services': 'aws',
};

export function skillKey(name: string): string {
  const plain = name.toLowerCase().replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim();
  if (ALIAS[plain]) return ALIAS[plain];
  const bare = plain.replace(/[.\s]?js$/, '').replace(/^restful /, 'rest ').replace(/\bapis$/, 'api').trim();
  return ALIAS[bare] ?? (bare || plain);
}

/** "AWS (S3, EKS)" is AWS, S3 and EKS; "JavaScript (ES6+)" is just JavaScript. */
function expand(item: string): string[] {
  const m = /^(.*?)\s*\(([^)]*,[^)]*)\)\s*$/.exec(item);
  return m ? [m[1], ...splitItems(m[2])] : [item.replace(/\s*\(.*?\)/g, '').trim()];
}

/** Every skill on your profile, one by one. */
export const profileSkills = (lines: string[]) => unique(toGroups(lines).flatMap((g) => g.items).flatMap(expand));

export function unique(names: string[]): string[] {
  const seen = new Set<string>();
  return names.filter((n) => n && !seen.has(skillKey(n)) && !!seen.add(skillKey(n)));
}

/** The same skills, spelled the way `known` spells them. */
export function align(names: string[], known: string[]): string[] {
  const spelling = new Map(known.map((k) => [skillKey(k), k]));
  return unique(names.map((n) => spelling.get(skillKey(n)) ?? n));
}

export function compareSkills(wanted: string[], mine: string[]) {
  const keys = new Set(mine.map(skillKey));
  return { have: wanted.filter((s) => keys.has(skillKey(s))), missing: wanted.filter((s) => !keys.has(skillKey(s))) };
}
