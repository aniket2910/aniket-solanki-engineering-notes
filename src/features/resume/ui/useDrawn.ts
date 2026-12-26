import { useEffect, useMemo, useState } from 'react';
import { drawPage } from '../draw/drawPage';
import { loadMeasure, type FontMeasure } from '../draw/measure';
import type { ResumePage } from '../model/types';

/** The resume laid out on its pages, once the PDF fonts have loaded. */
export function useDrawn(page: ResumePage) {
  const [font, setFont] = useState<FontMeasure>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    loadMeasure().then((f) => setFont(() => f), () => setFailed(true));
  }, []);
  const drawn = useMemo(() => (font ? drawPage(page, font) : undefined), [page, font]);
  return { drawn, font, failed };
}
