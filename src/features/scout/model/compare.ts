// Two or three jobs side by side: one row per question, with the best answer marked where one is clearly better.

import { FIT_LABEL } from '../../tracker/model/fit.ts';
import { range, shortDate, WORK_MODES } from '../../tracker/ui/options.ts';
import type { Assessed } from './assess.ts';
import { TYPE_LABEL } from './view.ts';

export const MAX_COMPARE = 3;

export interface CompareRow {
  label: string;
  cells: { text: string; note?: string; best: boolean }[];
}

const FIT_SCORE = { strong: 3, borderline: 2, below: 1 };
const share = (r: Assessed) => (r.have.length + r.missing.length ? r.have.length / (r.have.length + r.missing.length) : undefined);

/** The highest score wins, unless they are all equal or fewer than two are known. */
export function bestOf(scores: (number | undefined)[]): boolean[] {
  const known = scores.filter((s): s is number => s !== undefined);
  const top = Math.max(...known);
  return scores.map((s) => known.length > 1 && s === top && known.some((k) => k < top));
}

export function compareRows(jobs: Assessed[]): CompareRow[] {
  const row = (label: string, cell: (r: Assessed) => [text: string | undefined, note?: string], score?: (r: Assessed) => number | undefined): CompareRow => {
    const best = score ? bestOf(jobs.map(score)) : [];
    return { label, cells: jobs.map((r, i) => ({ text: cell(r)[0] || 'Not known', note: cell(r)[1] || undefined, best: best[i] ?? false })) };
  };
  // Amounts in two currencies cannot be ranked against each other.
  const oneCurrency = new Set(jobs.map((r) => r.lead.currency)).size === 1;
  return [
    row('Fit', (r) => [r.fit && FIT_LABEL[r.fit]], (r) => r.fit && FIT_SCORE[r.fit]),
    row('Pay a year', ({ lead: l }) => {
      const pay = range(l.salaryMin, l.salaryMax, l.currency);
      return [pay, pay && (l.payStated ? 'Stated in the posting' : 'Estimate')];
    }, ({ lead: l }) => (oneCurrency ? (l.salaryMax ?? l.salaryMin) : undefined)),
    row('Employee rating', ({ lead: l }) => [l.rating === undefined ? '' : `${l.rating.toFixed(1)} out of 5`, l.rating ? l.ratingSource : ''], (r) => r.lead.rating),
    row('Stability', ({ lead: l }) => [l.stability && (l.stability === 'steady' ? 'Looks stable' : 'Check stability'), l.stabilityNote], ({ lead: l }) => l.stability && (l.stability === 'steady' ? 1 : 0)),
    row('Skills you have', (r) => [share(r) === undefined ? '' : `${r.have.length} of ${r.have.length + r.missing.length}`, r.have.join(', ')], share),
    row('Skills to learn', (r) => [share(r) === undefined ? '' : r.missing.join(', ') || 'None']),
    row('Experience asked', ({ lead: l }) => [l.minYears === undefined ? 'Not stated' : `${l.minYears}+ years`]),
    row('Location', ({ lead: l }) => [l.location, WORK_MODES.find((m) => m.value === l.workMode)?.label]),
    row('Company type', ({ lead: l }) => [l.companyType && TYPE_LABEL[l.companyType]]),
    row('Culture', ({ lead: l }) => [l.culture]),
    row('Watch out for', ({ lead: l, checks }) => [[l.concern, ...checks.filter((c) => c.result === 'fail').map((c) => c.detail)].filter(Boolean).join('. ') || 'Nothing found so far']),
    row('Posted', ({ lead: l }) => [shortDate(l.postedOn), l.closedOn ? 'Now closed' : ''], ({ lead: l }) => (l.postedOn ? Date.parse(l.postedOn) : undefined)),
  ];
}
