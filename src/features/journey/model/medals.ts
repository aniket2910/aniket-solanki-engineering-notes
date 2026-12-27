// Medals: each has four levels, earned with entries you confirmed as proof. A higher level needs more
// than a bigger count: it has to hold over the years, and at the top someone else has to have noticed.

import type { Accomplishment, Quality } from '../../tracker/model/journalTypes.ts';
import { QUALITIES } from './qualities.ts';

interface Level {
  label: string;
  proofs: number;
  years: number;
  /** Proofs that came with a promotion, bonus or award. */
  recognised: number;
}

/** Named by what a teammate would say about you. */
export const MEDAL_LEVELS: Level[] = [
  { label: 'Not yet', proofs: 0, years: 0, recognised: 0 },
  { label: 'Has done it', proofs: 1, years: 1, recognised: 0 },
  { label: 'Keeps doing it', proofs: 3, years: 1, recognised: 0 },
  { label: 'Known for it', proofs: 5, years: 2, recognised: 0 },
  { label: 'Sets the bar', proofs: 8, years: 3, recognised: 1 },
];

export interface Medal {
  quality: Quality;
  level: number;
  proofs: Accomplishment[];
  /** What the next level still needs, in words. Empty at the top. */
  needs: string[];
}

const plural = (n: number, one: string) => `${n} more ${one}${n === 1 ? '' : 's'}`;

export function medals(all: Accomplishment[]): Medal[] {
  return QUALITIES.map((quality) => {
    const proofs = all.filter((a) => a.qualities?.includes(quality)).sort((a, b) => b.year - a.year || (b.month ?? 0) - (a.month ?? 0));
    const years = new Set(proofs.map((p) => p.year)).size;
    const recognised = proofs.filter((p) => p.kind === 'promotion' || p.kind === 'bonus' || p.kind === 'award').length;
    const level = MEDAL_LEVELS.filter((l) => proofs.length >= l.proofs && years >= l.years && recognised >= l.recognised).length - 1;
    const next = MEDAL_LEVELS[level + 1];
    const needs = next
      ? [
          proofs.length < next.proofs && plural(next.proofs - proofs.length, 'proof'),
          proofs.length > 0 && years < next.years && `proof from ${plural(next.years - years, 'year')}`,
          recognised < next.recognised && 'one that earned a promotion, bonus or award',
        ].filter((x): x is string => !!x)
      : [];
    return { quality, level, proofs, needs };
  });
}
