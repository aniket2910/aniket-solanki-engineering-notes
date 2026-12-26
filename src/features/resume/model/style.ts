// Ready-made looks, and the range each page setting may take.

import type { PageStyle } from './types.ts';

const BASE: PageStyle = {
  paper: 'a4',
  font: 'sans',
  align: 'center',
  size: 10,
  nameSize: 18,
  lineHeight: 1.2,
  sectionGap: 10,
  bulletGap: 1.5,
  marginX: 40,
  marginTop: 36,
  marginBottom: 36,
  upperName: false,
  headingRule: true,
  blueLinks: false,
  justify: false,
  datesRight: true,
};

export const PRESETS: { id: string; name: string; style: PageStyle }[] = [
  { id: 'classic', name: 'Classic', style: BASE },
  { id: 'compact', name: 'Compact', style: { ...BASE, align: 'left', headingRule: false, size: 9.5, nameSize: 16, lineHeight: 1.15, sectionGap: 8, bulletGap: 1 } },
  { id: 'traditional', name: 'Traditional', style: { ...BASE, paper: 'letter', font: 'serif', size: 10.5, upperName: true, blueLinks: true, justify: true } },
];

export const presetStyle = (id: string): PageStyle => ({ ...(PRESETS.find((p) => p.id === id) ?? PRESETS[0]).style });

export type NumberKey = 'size' | 'nameSize' | 'lineHeight' | 'sectionGap' | 'bulletGap' | 'marginX' | 'marginTop' | 'marginBottom';

export const LIMITS: Record<NumberKey, { min: number; max: number; step: number }> = {
  size: { min: 8.5, max: 12.5, step: 0.25 },
  nameSize: { min: 12, max: 28, step: 1 },
  lineHeight: { min: 1, max: 1.6, step: 0.01 },
  sectionGap: { min: 2, max: 24, step: 0.5 },
  bulletGap: { min: 0, max: 8, step: 0.25 },
  marginX: { min: 18, max: 90, step: 1 },
  marginTop: { min: 18, max: 90, step: 1 },
  marginBottom: { min: 18, max: 90, step: 1 },
};

/** Reads a stored style: anything missing or out of range falls back or is brought into range. */
export function parseStyle(v: Record<string, unknown>): PageStyle {
  const out = { ...presetStyle(typeof v.preset === 'string' ? v.preset : 'classic') };
  for (const k of Object.keys(LIMITS) as NumberKey[]) {
    const n = v[k];
    if (typeof n === 'number' && Number.isFinite(n)) out[k] = Math.min(LIMITS[k].max, Math.max(LIMITS[k].min, n));
  }
  for (const k of ['upperName', 'headingRule', 'blueLinks', 'justify', 'datesRight'] as const) if (typeof v[k] === 'boolean') out[k] = v[k];
  if (v.paper === 'a4' || v.paper === 'letter') out.paper = v.paper;
  if (v.font === 'serif' || v.font === 'sans') out.font = v.font;
  if (v.align === 'center' || v.align === 'left') out.align = v.align;
  return out;
}
