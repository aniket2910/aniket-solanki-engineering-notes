import type { ReactNode } from 'react';
import { range, shortDate, WORK_MODES } from '../../tracker/ui/options';
import type { Assessed } from '../model/assess';

function Fact({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-ink-4">{label}</dt>
      <dd className="font-medium text-ink">{children}</dd>
      {note && <dd className="text-xs text-ink-4">{note}</dd>}
    </div>
  );
}

/** Pay, rating, place and experience: always in the same spot, and "Not known" rather than missing. */
export function LeadFacts({ row }: { row: Assessed }) {
  const { lead: l, have, missing } = row;
  const pay = range(l.salaryMin, l.salaryMax, l.currency);
  const before = l.payWas && `was ${range(l.payWas.min, l.payWas.max, l.currency)} until ${shortDate(l.payWas.on)}`;
  const payNote = l.payStated ? 'Stated in the posting' : `Estimate${l.paySource ? `, ${l.paySource}` : ''}`;
  const mode = WORK_MODES.find((m) => m.value === l.workMode)?.label;
  const total = have.length + missing.length;
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
      <Fact label="Pay a year" note={pay ? [payNote, before].filter(Boolean).join(', ') : undefined}>
        {pay || 'Not known'}
      </Fact>
      <Fact label="Employee rating" note={l.rating ? l.ratingSource : undefined}>
        {l.rating ? `${l.rating.toFixed(1)} out of 5` : 'Not known'}
      </Fact>
      <Fact label="Location" note={l.location ? mode : undefined}>
        {l.location || mode || 'Not known'}
      </Fact>
      <Fact label="Experience asked">{l.minYears === undefined ? 'Not stated' : `${l.minYears}+ years`}</Fact>
      {total > 0 && (
        <div className="col-span-2">
          <dt className="text-xs text-ink-4">
            Skills: you have {have.length} of {total}
          </dt>
          <dd className="text-ink-2">
            {have.join(', ')}
            {missing.length > 0 && <span className="text-ink-4">{have.length ? ' · ' : ''}not on your profile: {missing.join(', ')}</span>}
          </dd>
        </div>
      )}
    </dl>
  );
}
