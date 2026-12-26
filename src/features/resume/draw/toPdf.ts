// Draws the marks into a PDF with real (selectable, ATS-readable) text and clickable links.

import type { ResumePage } from '../model/types.ts';
import type { Drawn } from './drawPage.ts';
import { drawPage } from './drawPage.ts';
import { FONT_NAME, loadMeasure } from './measure.ts';
import type { Mark } from './writer.ts';

const BLUE = [17, 85, 204] as const;

export async function resumePdf(p: ResumePage): Promise<Blob> {
  const [{ jsPDF }, font] = await Promise.all([import('jspdf'), loadMeasure()]);
  const drawn: Drawn = drawPage(p, font);
  const doc = new jsPDF({ unit: 'pt', format: p.style.paper });
  doc.setProperties({ title: `${p.name} Resume`, author: p.name });
  const color = (link: boolean): [number, number, number] => (link && p.style.blueLinks ? [...BLUE] : [0, 0, 0]);

  const put = (m: Mark) => {
    if (m.t === 'dot') return doc.setFillColor(0, 0, 0).circle(m.x, m.y, m.r, 'F');
    if (m.t === 'link') return doc.link(m.x, m.y, m.w, m.h, { url: m.href });
    if (m.t === 'rule') return doc.setDrawColor(...color(m.link)).setLineWidth(m.thin ? 0.5 : 0.75).line(m.x, m.y, m.x + m.w, m.y);
    doc.setFont(FONT_NAME[p.style.font], m.bold ? 'bold' : 'normal').setFontSize(m.size).setTextColor(...color(m.link));
    // jsPDF justifies every line but the last with real word spacing, so an empty line follows.
    if (m.extra > 0 && m.words.length > 1) return doc.text([m.text, ''], m.x, m.y, { align: 'justify', maxWidth: m.w });
    return doc.text(m.text, m.x, m.y);
  };
  drawn.pages.forEach((marks, i) => {
    if (i) doc.addPage();
    marks.forEach(put);
  });
  return doc.output('blob');
}
