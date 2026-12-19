import { Link } from 'react-router-dom';
import type { Insights } from '../../model/insights';
import { Panel } from '../detail/Panel';
import { readPath } from '../topicLink';
import { StatBars } from './StatBars';

/** What interviews ask most, and where you struggled, with a way straight into the notes. */
export function TopicsPanel({ topics }: { topics: Insights['topics'] }) {
  const weak = topics.filter((t) => t.weak > 0).sort((a, b) => b.weak - a.weak);
  const max = Math.max(1, ...topics.map((t) => t.asked));
  return (
    <>
      <Panel title="Most asked">
        <StatBars bars={topics.map((t) => ({ key: t.topic, label: t.label, n: t.asked }))} max={max} tone="viz-3" empty="Log the questions from your rounds to see which topics come up most." />
      </Panel>
      <Panel title="Revise next">
        {weak.length ? (
          <ul className="flex flex-col divide-y divide-line">
            {weak.map((t) => {
              const to = readPath(t.topic);
              return (
                <li key={t.topic} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span>
                    <span className="text-ink">{t.label}</span>
                    <span className="ml-2 text-xs text-ink-4">
                      struggled {t.weak} of {t.asked}
                    </span>
                  </span>
                  {to ? (
                    <Link to={to} className="shrink-0 text-sm no-underline">
                      Revise →
                    </Link>
                  ) : (
                    <span className="shrink-0 text-xs text-ink-4">Notes coming</span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-ink-4">Mark questions you struggled with in a round, and the topics to revise show up here.</p>
        )}
      </Panel>
    </>
  );
}
