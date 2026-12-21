// The built-in PDF fonts (Helvetica, Times) only cover Windows-1252, so characters outside it are
// written as their nearest ASCII instead of disappearing or printing as junk.

const SWAPS: [RegExp, string][] = [
  [/→/g, '->'],
  [/←/g, '<-'],
  [/≈/g, '~'],
  [/≥/g, '>='],
  [/≤/g, '<='],
  [/[✓✔]/g, '-'],
  [/[●▪◦]/g, '•'],
];

export const safe = (s: string) =>
  SWAPS.reduce((t, [re, to]) => t.replace(re, to), s).replace(/[^\u0000-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac]/g, '');
