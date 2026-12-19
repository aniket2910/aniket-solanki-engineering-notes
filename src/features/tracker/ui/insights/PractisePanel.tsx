import { Link } from 'react-router-dom';
import type { Practice } from '../../model/roundPlan';
import { shortDate } from '../options';
import { Panel } from '../detail/Panel';
import { readPath } from '../topicLink';

const SHOWN = 3;

/** I14: what the round reviews said to practise, by topic, with the notes to open for each. */
export function PractisePanel({ topics }: { topics: Practice[] }) {
  return (
    <Panel title="What to practise">
      {topics.length ? (
        <ul className="flex flex-col divide-y divide-line">
          {topics.map((t) => {
            const to = readPath(t.topic);
            return (
              <li key={t.topic} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    <span className="font-medium text-ink">{t.label}</span>
                    <span className="ml-2 text-xs text-ink-4">
                      from {t.items.length} review note{t.items.length === 1 ? '' : 's'}
                    </span>
                  </span>
                  {to ? (
                    <Link to={to} className="shrink-0 text-sm no-underline">
                      Open notes →
                    </Link>
                  ) : (
                    <span className="shrink-0 text-xs text-ink-4">Notes coming</span>
                  )}
                </div>
                <ul className="flex flex-col gap-1 text-sm text-ink-2">
                  {t.items.slice(0, SHOWN).map((x, i) => (
                    <li key={i}>
                      • {x.what}
                      <span className="ml-2 text-xs text-ink-4">
                        {x.company}, {shortDate(x.on)}
                      </span>
                    </li>
                  ))}
                </ul>
                {t.items.length > SHOWN && <p className="text-xs text-ink-4">and {t.items.length - SHOWN} more</p>}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-ink-4">Debrief a round and save it with a review: what to practise from each one collects here.</p>
      )}
    </Panel>
  );
}
