import { useState } from 'react';
import { Button } from '../../../design-system/Button';
import { MultiChips } from '../../../design-system/form/Chips';
import type { Accomplishment, Quality } from '../../tracker/model/journalTypes';
import { saveQualities } from '../../tracker/model/journal';
import { apply } from '../../tracker/store/useTracker';
import { bulletOf } from '../../tracker/model/resume';
import { isReviewed, QUALITIES, QUALITY, suggest } from '../model/qualities';

const OPTIONS = QUALITIES.map((value) => ({ value, label: QUALITY[value].label }));

function One({ entry, left, onAll }: { entry: Accomplishment; left: number; onAll: () => void }) {
  const [picked, setPicked] = useState<Quality[]>(() => suggest(entry));
  return (
    <section className="flex flex-col gap-4 rounded-m border border-accent/40 bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <h2 className="font-semibold text-ink">What does this show about you?</h2>
          <p className="text-sm text-ink-3">{left} {left === 1 ? 'entry' : 'entries'} to look at. The picks are guesses from your own words. Only what you confirm counts for a medal.</p>
        </div>
        {left > 1 && <Button small variant="ghost" onClick={onAll}>Accept all guesses</Button>}
      </div>
      <div>
        <p className="font-medium text-ink">{entry.title} <span className="font-normal text-ink-4">{entry.year}</span></p>
        <p className="text-sm text-ink-3">{bulletOf(entry)}</p>
      </div>
      <MultiChips label="What it shows" options={OPTIONS} value={picked} onChange={setPicked} />
      <Button variant="primary" className="self-start" onClick={() => apply(saveQualities({ [entry.id]: picked }))}>{picked.length ? 'Confirm' : 'None of these'}</Button>
    </section>
  );
}

/** Goes through the entries you have not looked at yet, newest first. */
export function ProofReview({ entries }: { entries: Accomplishment[] }) {
  const open = entries.filter((a) => !isReviewed(a)).sort((a, b) => b.year - a.year);
  if (!open.length) return null;
  const all = () => {
    if (window.confirm(`Accept the guesses for ${open.length} entries? You can change any of them later.`)) apply(saveQualities(Object.fromEntries(open.map((a) => [a.id, suggest(a)]))), 'Accepted the guesses');
  };
  return <One key={open[0].id} entry={open[0]} left={open.length} onAll={all} />;
}
