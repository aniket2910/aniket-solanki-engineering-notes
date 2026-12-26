// Text widths from the PDF's own fonts, as a multiple of the font size, cached because fitting a
// page measures the same words many times.

import { safe } from './safeText.ts';

export type FontMeasure = (text: string, bold: boolean, font: 'serif' | 'sans') => number;
export const FONT_NAME = { serif: 'times', sans: 'helvetica' } as const;

let ready: Promise<FontMeasure> | undefined;

/** jsPDF is large, so it loads the first time a resume is shown. */
export function loadMeasure(): Promise<FontMeasure> {
  return (ready ??= import('jspdf').then(({ jsPDF }) => {
    const doc = new jsPDF({ unit: 'pt' });
    const cache = new Map<string, number>();
    return (text, bold, font) => {
      const key = `${font}${bold ? 'b' : 'n'}${text}`;
      let w = cache.get(key);
      if (w === undefined) {
        doc.setFont(FONT_NAME[font], bold ? 'bold' : 'normal');
        // Without kerning, because jsPDF draws without it: kerned widths come out too short.
        w = doc.getStringUnitWidth(safe(text), { doKerning: false });
        cache.set(key, w);
      }
      return w;
    };
  }));
}
