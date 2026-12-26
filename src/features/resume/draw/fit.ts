// "Fill one page": picks the font size and spacing that make the content end at the bottom margin,
// so there is neither a second page nor an empty strip. Margins stay as you set them.

import type { PageStyle, ResumePage } from '../model/types.ts';
import { drawPage } from './drawPage.ts';
import type { FontMeasure } from './measure.ts';

const SIZES = [9, 9.25, 9.5, 9.75, 10, 10.25, 10.5, 10.75, 11, 11.25, 11.5];
/** The spacing at tightness t: 0 is as tight as still reads well, 1 as open as still looks tidy. */
const spacing = (t: number) => ({ lineHeight: 1.08 + t * 0.32, sectionGap: 6 + t * 10, bulletGap: t * 4 });
/** Between tight and open, where a resume reads best. */
const COMFORT = 0.4;

/** The fitting style, or undefined when there is too much text for one page. */
export function fillOnePage(p: ResumePage, font: FontMeasure): PageStyle | undefined {
  let best: { style: PageStyle; off: number } | undefined;
  for (const size of SIZES) {
    const at = (t: number): PageStyle => ({ ...p.style, size, ...spacing(t) });
    const fits = (t: number) => drawPage({ ...p, style: at(t) }, font).pages.length === 1;
    if (!fits(0)) break;
    let lo = 0;
    let hi = 1;
    if (fits(1)) lo = 1;
    else for (let i = 0; i < 12; i++) fits((lo + hi) / 2) ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
    const off = Math.abs(lo - COMFORT);
    if (!best || off <= best.off) best = { style: at(lo), off };
  }
  return best?.style;
}
