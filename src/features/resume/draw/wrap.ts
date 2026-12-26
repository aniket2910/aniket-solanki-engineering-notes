// Line breaking, apart from any PDF library so it stays small and testable: runs of normal, bold
// and linked text are broken into rows that fit, then each row into same-style segments to draw.

import { safe } from './safeText.ts';

export type Run = { text: string; bold?: boolean; href?: string };
/** A word with the space after it, if any. */
export type Word = { w: string; bold: boolean; href?: string };
export type Measure = (text: string, bold: boolean) => number;

/** Breaks runs into rows; `avail(i)` is the width row i may fill. */
export function wrap(parts: Run[], measure: Measure, avail: (row: number) => number): Word[][] {
  const words = parts.flatMap((p) =>
    safe(p.text)
      .split(/(?<= )/)
      .filter(Boolean)
      .map((w): Word => ({ w, bold: !!p.bold, href: p.href })),
  );
  const rows: Word[][] = [[]];
  let used = 0;
  for (const word of words) {
    const w = measure(word.w.trimEnd(), word.bold);
    if (used + w > avail(rows.length - 1) && rows.at(-1)!.length) (rows.push([]), (used = 0));
    if (!rows.at(-1)!.length && rows.length > 1 && !word.w.trim()) continue; // no space at the start of a wrapped row
    rows.at(-1)!.push(word);
    used += measure(word.w, word.bold);
  }
  return rows;
}

/** A row's width without its trailing space, and how many word gaps it has. */
export function rowMetrics(row: Word[], measure: Measure) {
  const last = row.at(-1);
  const trailing = last?.w.endsWith(' ') ? measure(' ', last.bold) : 0;
  return {
    natural: row.reduce((n, w) => n + measure(w.w, w.bold), 0) - trailing,
    gaps: row.slice(0, -1).filter((w) => w.w.endsWith(' ')).length,
  };
}

/** Consecutive words in one style joined, so each is drawn as one string with real spaces. */
export function segments(row: Word[]): { text: string; bold: boolean; href?: string }[] {
  const segs: { text: string; bold: boolean; href?: string }[] = [];
  for (const w of row) {
    const last = segs.at(-1);
    if (last && last.bold === w.bold && last.href === w.href) last.text += w.w;
    else segs.push({ text: w.w, bold: w.bold, href: w.href });
  }
  return segs;
}
