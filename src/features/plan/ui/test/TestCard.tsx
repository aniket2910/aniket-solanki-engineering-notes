import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { addDays } from '../../../dsa/progress/dates';
import { cleared, reviewed, skipTest, solvedIn, timeText } from '../../model/testResult';
import { TEST_NAME } from '../../model/testSchedule';
import { planPath } from '../../paths';
import { changePlan } from '../../store';
import type { Planner } from '../../usePlanner';

/** Today's test on the Today page: start it, carry on, review it, or skip it after a warning. */
export function TestCard({ p }: { p: Planner }) {
  const [asking, setAsking] = useState(false);
  const { slot, today, tests } = p;
  if (!slot) return null;
  const t = tests[slot.id];
  const missed = slot.id < today;
  const skips = Object.values(tests).filter((x) => x.skipped && x.id > addDays(today, -30)).length;
  const count = slot.covered + 1;
  const line = !t
    ? `${count} problem${count === 1 ? '' : 's'}${slot.questions ? ` and ${slot.questions} short questions` : ''} in ${slot.minutes} minutes.${slot.covered ? ' One comes from a topic you have not reached yet.' : ''}`
    : !t.finishedAt
      ? 'Your test is running.'
      : `${solvedIn(t)} of ${t.problems.length} solved · ${timeText(t)}${reviewed(t) ? (cleared(t) ? ' · cleared' : '') : '. Review it while it is fresh.'}`;
  const action = !t ? 'Start test' : !t.finishedAt ? 'Continue' : reviewed(t) ? 'See the review' : 'Review it';

  return (
    <section className="flex flex-col gap-4 rounded-m border border-accent/40 bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <Icon name="target" size={18} className="mt-1 shrink-0 text-accent" />
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-ink">{TEST_NAME[slot.kind]}{missed && ' from yesterday'}</h2>
            <p className="text-sm text-ink-3">{line}{missed && !t && ' Today is the last day to take it.'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!t && !asking && <Button variant="ghost" onClick={() => setAsking(true)}>Skip</Button>}
          <Link to={planPath.test(slot.id)} className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-surface no-underline hover:opacity-90">{action}</Link>
        </div>
      </div>
      {asking && !t && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-m bg-note px-4 py-3 text-sm text-note-ink">
          <p className="min-w-0 flex-1 basis-72">
            A test shows what you can do under a clock, and reading notes cannot. {skips > 0 && `You skipped ${skips} in the last 30 days. `}
            {missed ? 'Skipping records it as skipped.' : 'Leave it for now and it is still here tomorrow. Skipping records it as skipped.'}
          </p>
          <div className="flex gap-2">
            <Button small onClick={() => setAsking(false)}>Keep it</Button>
            <Button small variant="danger" onClick={() => changePlan(skipTest(slot.id, slot.kind, Date.now()))}>Skip it</Button>
          </div>
        </div>
      )}
    </section>
  );
}
