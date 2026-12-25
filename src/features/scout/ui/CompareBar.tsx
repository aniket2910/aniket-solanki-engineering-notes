import { Button } from '../../../design-system/Button';
import type { Assessed } from '../model/assess';
import { MAX_COMPARE } from '../model/compare';

/** Stays at the bottom while you pick jobs to compare. */
export function CompareBar({ jobs, onOpen, onClear }: { jobs: Assessed[]; onOpen: () => void; onClear: () => void }) {
  return (
    <div role="region" aria-label="Jobs to compare" className="sticky bottom-5 z-10 mx-auto flex w-fit max-w-full flex-wrap items-center gap-3 rounded-2xl border border-line-strong bg-surface px-4 py-3 text-sm shadow-lg">
      <span className="text-ink-2">
        {jobs.map((j) => j.lead.company).join(', ')}
        <span className="text-ink-4">{jobs.length < 2 ? ' · pick one more to compare' : jobs.length < MAX_COMPARE ? ' · you can add one more' : ''}</span>
      </span>
      <Button small variant="primary" disabled={jobs.length < 2} onClick={onOpen}>
        Compare {jobs.length}
      </Button>
      <Button small variant="ghost" onClick={onClear}>
        Clear
      </Button>
    </div>
  );
}
