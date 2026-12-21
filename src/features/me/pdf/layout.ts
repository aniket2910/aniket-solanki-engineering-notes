// Line breaking for the PDF writer, apart from jsPDF so it stays small and testable: mixed normal
// and bold runs are broken into rows that fit, then each row into same-style segments to draw.

import { safe } from './pdfText';

export type Style = { size: number; bold?: boolean };
export type Run = { text: string; bold?: boolean };
/** A word with the space after it, if any. */
export type Word = { w: string; bold: boolean };
export type Measure = (text: string, s: Style) => number;

/** Breaks runs into rows; `avail(i)` is the width row i may fill. */
export function wrap(parts: Run[], size: number, measure: Measure, avail: (row: number) => number): Word[][] {
  const words = parts.flatMap((p) =>
    safe(p.text)
      .split(/(?<= )/)
      .filter(Boolean)
      .map((w) => ({ w, bold: !!p.bold })),
  );
  const rows: Word[][] = [[]];
  let used = 0;
  for (const word of words) {
    const w = measure(word.w.trimEnd(), { size, bold: word.bold });
    if (used + w > avail(rows.length - 1) && rows.at(-1)!.length) (rows.push([]), (used = 0));
    rows.at(-1)!.push(word);
    used += measure(word.w, { size, bold: word.bold });
  }
  return rows;
}

/** A row's width without its trailing space, and how many word gaps it has. */
export function rowMetrics(row: Word[], size: number, measure: Measure) {
  const trailing = row.at(-1)?.w.endsWith(' ') ? measure(' ', { size, bold: row.at(-1)!.bold }) : 0;
  return {
    natural: row.reduce((n, w) => n + measure(w.w, { size, bold: w.bold }), 0) - trailing,
    gaps: row.slice(0, -1).filter((w) => w.w.endsWith(' ')).length,
  };
}

/** Consecutive words in one style joined, so each is drawn as one string with real spaces. */
export function segments(row: Word[]): { text: string; bold: boolean }[] {
  const segs: { text: string; bold: boolean }[] = [];
  for (const w of row) {
    const last = segs.at(-1);
    if (last && last.bold === w.bold) last.text += w.w;
    else segs.push({ text: w.w, bold: w.bold });
  }
  return segs;
}
