// A small writer over jsPDF: it keeps the cursor, wraps text to the page, justifies it when asked,
// starts a new page when the next line will not fit, and draws links. Units are points.

import type { jsPDF } from 'jspdf';
import { rowMetrics, segments, wrap, type Run, type Style } from './layout';
import { safe } from './pdfText';

export type { Run, Style };
export type PenOptions = {
  margin: { x: number; y: number };
  font: 'helvetica' | 'times';
  justify: boolean;
  link: [number, number, number];
};

export function pen(doc: jsPDF, o: PenOptions) {
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const width = W - o.margin.x * 2;
  let y = o.margin.y;
  const lineH = (size: number) => size * 1.15;
  const font = (s: Style) => (doc.setFont(o.font, s.bold ? 'bold' : 'normal'), doc.setFontSize(s.size));
  const measure = (text: string, s: Style) => (font(s), doc.getTextWidth(safe(text)));
  const room = (h: number) => {
    if (y + h <= H - o.margin.y) return;
    doc.addPage();
    y = o.margin.y;
  };
  // jsPDF justifies every line but the last of what it is given, with real word spacing (Tw), so
  // each line is passed with an empty one after it, and a paragraph's last line is left ragged.
  const line = (text: string, x: number, size: number, justify: boolean, maxWidth: number) =>
    doc.text(justify ? [text, ''] : text, x, y + size, justify ? { align: 'justify', maxWidth } : undefined);

  /** Runs of normal and bold text, wrapped as one paragraph from `indent`. */
  function runs(parts: Run[], size: number, indent = 0, hang = indent) {
    const rows = wrap(parts, size, measure, (i) => width - (i ? hang : indent));
    rows.forEach((row, i) => {
      room(lineH(size));
      const indentHere = i ? hang : indent;
      const { natural, gaps } = rowMetrics(row, size, measure);
      const extra = o.justify && i < rows.length - 1 && gaps ? (width - indentHere - natural) / gaps : 0;
      const segs = segments(row);
      const sp = (bold: boolean) => measure(' ', { size, bold });
      let x = o.margin.x + indentHere;
      segs.forEach((seg, k) => {
        const text = seg.text.trimEnd();
        const inner = text.split(' ').length - 1;
        const w = measure(text, { size, bold: seg.bold });
        line(text, x, size, extra > 0 && inner > 0, w + extra * inner);
        x += w + extra * inner + (seg.text.endsWith(' ') && k < segs.length - 1 ? sp(seg.bold) + extra : 0);
      });
      y += lineH(size);
    });
  }

  return {
    gap: (pt: number) => void (y += pt),
    /** A wrapped paragraph, or each line centred on the page. */
    text(text: string, s: Style, center = false) {
      if (!center) return runs([{ text, bold: s.bold }], s.size);
      font(s);
      for (const l of doc.splitTextToSize(safe(text), width) as string[])
        (room(lineH(s.size)), doc.text(l, W / 2, y + s.size, { align: 'center' }), (y += lineH(s.size)));
    },
    runs,
    width: measure,
    /** A bullet, its text indented 18pt and wrapping under itself. */
    bullet(parts: Run[] | string, s: Style) {
      room(lineH(s.size));
      doc.setFillColor(0, 0, 0);
      doc.circle(o.margin.x + 8, y + s.size * 0.68, s.size * 0.15, 'F');
      runs(typeof parts === 'string' ? [{ text: parts }] : parts, s.size, 18, 18);
    },
    /** Left text in bold and right text on one line (a role and its dates). */
    split(left: string, right: string, s: Style) {
      room(lineH(s.size));
      font({ ...s, bold: true });
      doc.text(safe(left), o.margin.x, y + s.size, {
        maxWidth: width - measure(right, s) - 12,
      });
      font(s);
      doc.text(safe(right), W - o.margin.x, y + s.size, { align: 'right' });
      y += lineH(s.size);
    },
    /** Contact items joined by " | ", links clickable and coloured, centred or flush left. */
    row(items: { text: string; href?: string }[], s: Style, center: boolean) {
      const sep = measure(' | ', s);
      const total = items.reduce((n, it, i) => n + measure(it.text, s) + (i ? sep : 0), 0);
      let x = center ? (W - Math.min(total, width)) / 2 : o.margin.x;
      room(lineH(s.size));
      font(s);
      items.forEach((it, i) => {
        if (i) (doc.setTextColor(0), doc.text(' | ', x, y + s.size), (x += sep));
        const w = measure(it.text, s);
        if (it.href) {
          doc.setTextColor(...o.link);
          doc.textWithLink(safe(it.text), x, y + s.size, { url: it.href });
          doc
            .setDrawColor(...o.link)
            .setLineWidth(0.5)
            .line(x, y + s.size + 1.2, x + w, y + s.size + 1.2);
        } else doc.text(safe(it.text), x, y + s.size);
        x += w;
      });
      doc.setTextColor(0);
      y += lineH(s.size);
    },
    /** A full-width black rule at the cursor. */
    rule() {
      doc
        .setDrawColor(0)
        .setLineWidth(0.75)
        .line(o.margin.x, y, W - o.margin.x, y);
    },
  };
}
