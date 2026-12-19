import { Link } from 'react-router-dom';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { useAi, useAiTask } from '../../../ai/useAi';
import { setReview } from '../../model/aiEdits';
import { reviewInput } from '../../model/roundPlan';
import { TOPIC } from '../../model/rounds';
import type { Application, Review, Round } from '../../model/types';
import { apply } from '../../store/useTracker';
import { shortDate } from '../options';
import { readPath } from '../topicLink';
import { AiStatus } from './AiStatus';

function List({ label, items }: { label: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="text-xs font-medium text-ink-4">{label}</p>
      <ul className="text-sm text-ink-2">
        {items.map((s, i) => (
          <li key={i}>• {s}</li>
        ))}
      </ul>
    </div>
  );
}

/** F6: strengths, gaps and what to revise for one round, from your own notes on it. */
export function RoundReview({ app, round: r }: { app: Application; round: Round }) {
  const { on } = useAi();
  const { run, busy, error } = useAiTask<Review>();
  const rev = r.review;

  const ask = async () => {
    const result = await run('review', reviewInput(app, r));
    if (result) apply(setReview(app.id, r.id, result));
  };

  return (
    <div className="flex flex-col gap-3 rounded-m bg-fill px-4 py-3">
      {rev ? (
        <>
          <List label="What went well" items={rev.strengths} />
          <List label="Gaps" items={rev.gaps} />
          {rev.revise.length > 0 && (
            <div>
              <p className="text-xs font-medium text-ink-4">Revise</p>
              <ul className="text-sm text-ink-2">
                {rev.revise.map((x, i) => {
                  const read = readPath(x.topic);
                  return (
                    <li key={i}>
                      • {x.what} {read ? <Link to={read}>({TOPIC[x.topic]} notes)</Link> : <span className="text-ink-4">({TOPIC[x.topic]})</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <p className="text-xs text-ink-4">
            Review by {rev.by} · {shortDate(rev.on)}
          </p>
        </>
      ) : (
        !busy && <p className="text-sm text-ink-3">Write down the questions and how it went, then ask for a second opinion: what went well, the gaps, and what to revise.</p>
      )}
      <AiStatus busy={busy} error={error} working="Reviewing…" />
      <div className="flex gap-2">
        {on && (
          <Button small disabled={busy} onClick={ask}>
            <Icon name="spark" size={13} />
            {rev ? 'Review again' : 'Review this round'}
          </Button>
        )}
        {rev && (
          <Button small variant="ghost" onClick={() => apply(setReview(app.id, r.id, undefined))}>
            Remove review
          </Button>
        )}
      </div>
    </div>
  );
}
