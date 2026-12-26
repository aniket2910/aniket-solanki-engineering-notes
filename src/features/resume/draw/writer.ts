// Lays text out on pages and records what to draw where. Both the preview and the PDF draw exactly
// these marks, so the page you see is the page you download. Units are points.

import type { PageStyle } from '../model/types.ts';
import type { FontMeasure } from './measure.ts';
import { rowMetrics, segments, wrap, type Run } from './wrap.ts';

export type Mark =
  /** `extra` widens each space, for justified rows; `words` gives each word its place. */
  | { t: 'text'; x: number; y: number; size: number; bold: boolean; text: string; w: number; extra: number; words: { text: string; x: number }[]; link: boolean }
  | { t: 'rule'; x: number; y: number; w: number; thin: boolean; link: boolean }
  | { t: 'dot'; x: number; y: number; r: number }
  | { t: 'link'; x: number; y: number; w: number; h: number; href: string };

export const PAPER = { a4: { w: 595.28, h: 841.89 }, letter: { w: 612, h: 792 } } as const;

type Options = { size?: number; indent?: number; center?: boolean; ragged?: boolean; right?: string };

export function writer(s: PageStyle, font: FontMeasure) {
  const { w: W, h: H } = PAPER[s.paper];
  const width = W - s.marginX * 2;
  const pages: Mark[][] = [[]];
  let y = s.marginTop;
  const draw = (m: Mark) => pages.at(-1)!.push(m);
  const lineH = (size: number) => size * s.lineHeight;
  const measure = (size: number) => (text: string, bold: boolean) => font(text, bold, s.font) * size;
  /** Starts a new page when `h` more points do not fit on this one. */
  const room = (h: number) => {
    if (y + h <= H - s.marginBottom + 0.01) return;
    pages.push([]);
    y = s.marginTop;
  };

  function segment(seg: { text: string; bold: boolean; href?: string }, x0: number, base: number, size: number, extra: number) {
    const m = measure(size);
    const space = m(' ', seg.bold) + extra;
    const x = x0 + (seg.text.length - seg.text.trimStart().length) * space;
    const text = seg.text.trim();
    let at = x;
    const words = text.split(' ').map((w) => {
      const word = { text: w, x: at };
      at += m(w, seg.bold) + space;
      return word;
    });
    const w = at - space - x;
    if (text) {
      draw({ t: 'text', x, y: base, size, bold: seg.bold, text, w, extra, words, link: !!seg.href });
      if (seg.href) {
        draw({ t: 'rule', x, y: base + 1.3, w, thin: true, link: true });
        draw({ t: 'link', x, y: base - size * 0.8, w, h: size, href: seg.href });
      }
    }
    return x + w + (seg.text.length - seg.text.trimEnd().length) * space;
  }

  /** One paragraph. `right` puts short text at the right edge of its first row. */
  function runs(parts: Run[], { size = s.size, indent = 0, center = false, ragged = false, right = '' }: Options = {}) {
    const m = measure(size);
    const keep = right ? m(right, false) + 14 : 0;
    wrap(parts, m, (i) => width - indent - (i ? 0 : keep)).forEach((row, i, rows) => {
      room(lineH(size));
      const base = y + lineH(size) / 2 + size * 0.32;
      const { natural, gaps } = rowMetrics(row, m);
      const extra = s.justify && !ragged && i < rows.length - 1 && gaps ? (width - indent - natural) / gaps : 0;
      let x = s.marginX + indent + (center ? (width - natural) / 2 : 0);
      for (const seg of segments(row)) x = segment(seg, x, base, size, extra);
      if (right && !i) segment({ text: right, bold: false }, W - s.marginX - m(right, false), base, size, 0);
      y += lineH(size);
    });
  }

  return {
    pages,
    runs,
    lineH,
    room,
    gap: (pt: number) => void (y += pt),
    bullet(text: Run[]) {
      room(lineH(s.size));
      draw({ t: 'dot', x: s.marginX + 7, y: y + lineH(s.size) / 2 + s.size * 0.06, r: s.size * 0.14 });
      runs(text, { indent: 16 });
    },
    rule: () => draw({ t: 'rule', x: s.marginX, y, w: width, thin: false, link: false }),
    /** Where the last page's content ends. */
    bottom: () => y,
  };
}
