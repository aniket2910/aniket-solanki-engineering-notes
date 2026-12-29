// The rules behind the join, window and closure widgets. Plain functions, checked by scripts/check-dbms.ts.

import type { Cell } from './data.ts';

export type JoinType = 'inner' | 'left' | 'right' | 'full' | 'cross';
export type Dependency = [from: string, to: string];

/** Joins on `left[lc] = right[rc]`. NULL never equals anything, so it never matches. */
export function join(type: JoinType, left: Cell[][], right: Cell[][], lc: number, rc: number): Cell[][] {
  if (type === 'cross') return left.flatMap((l) => right.map((r) => [...l, ...r]));
  const blank = (rows: Cell[][]) => rows[0].map(() => null);
  const matches = (l: Cell[], r: Cell[]) => l[lc] !== null && l[lc] === r[rc];
  const out = left.flatMap((l) => {
    const hits = right.filter((r) => matches(l, r)).map((r) => [...l, ...r]);
    return hits.length || type === 'inner' || type === 'right' ? hits : [[...l, ...blank(right)]];
  });
  if (type === 'inner' || type === 'left') return out;
  return [...out, ...right.filter((r) => !left.some((l) => matches(l, r))).map((r) => [...blank(left), ...r])];
}

export interface Ranked {
  row: Cell[];
  rowNumber: number;
  rank: number;
  denseRank: number;
}

/** Ranks rows from high to low on `by`, starting again for each value of `partition`. */
export function rankRows(rows: Cell[][], by: number, partition?: number): Ranked[] {
  const key = (r: Cell[]) => (partition === undefined ? '' : String(r[partition]));
  return [...new Set(rows.map(key))].sort().flatMap((group) => {
    const values = rows.filter((r) => key(r) === group).sort((a, b) => Number(b[by]) - Number(a[by]));
    return values.map((row, i) => {
      const higher = values.filter((v) => Number(v[by]) > Number(row[by]));
      return { row, rowNumber: i + 1, rank: higher.length + 1, denseRank: new Set(higher.map((v) => v[by])).size + 1 };
    });
  });
}

/** Every column that `start` decides, with the rule that added each one. */
export function closure(start: string[], rules: Dependency[]) {
  const known = new Set(start);
  const used: Dependency[] = [];
  for (let grew = true; grew; ) {
    grew = false;
    for (const rule of rules) {
      if (known.has(rule[1]) || !rule[0].split(',').every((c) => known.has(c))) continue;
      known.add(rule[1]);
      used.push(rule);
      grew = true;
    }
  }
  return { known, used };
}

/** A super key decides every column. A candidate key is a super key with nothing extra in it. */
export function keyKind(picked: string[], all: string[], rules: Dependency[]): 'none' | 'super' | 'candidate' {
  const covers = (cols: string[]) => closure(cols, rules).known.size === all.length;
  if (!picked.length || !covers(picked)) return 'none';
  return picked.some((c) => covers(picked.filter((p) => p !== c))) ? 'super' : 'candidate';
}
