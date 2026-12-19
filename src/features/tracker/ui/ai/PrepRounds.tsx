import { Link } from 'react-router-dom';
import { Badge } from '../../../../design-system/Badge';
import { Icon } from '../../../../design-system/Icon';
import { useMatcher } from '../../../search/useMatcher';
import { TOPIC } from '../../model/rounds';
import type { PrepRound } from '../../model/types';
import { readPath } from '../topicLink';
import { PrepQuestion } from './PrepQuestion';

const LEVEL = { easy: { tone: 'faint', label: 'Easy' }, medium: { tone: 'warn', label: 'Medium' }, hard: { tone: 'danger', label: 'Hard' } } as const;

/** I16: the company's rounds in order, what each looks like, how hard and how long, the questions people reported, and the notes to practise. */
export function PrepRounds({ rounds, done }: { rounds: PrepRound[]; done: number }) {
  const match = useMatcher();
  return (
    <ol className="flex flex-col gap-3">
      {rounds.map((r, i) => {
        const read = readPath(r.topic);
        const past = i < done;
        return (
          <li key={`${r.name}-${i}`} className="flex flex-col gap-2 rounded-m border border-line px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              {past ? <Icon name="check" size={13} className="text-accent" /> : <span className="text-xs text-ink-4 tabular-nums">{i + 1}</span>}
              <span className="text-sm font-medium text-ink">{r.name}</span>
              <Badge tone="faint">{TOPIC[r.topic]}</Badge>
              {r.difficulty && <Badge tone={LEVEL[r.difficulty].tone}>{LEVEL[r.difficulty].label}</Badge>}
              {r.minutes && <span className="text-xs text-ink-4">{r.minutes} min</span>}
              {past && <span className="text-xs text-ink-4">done</span>}
              {read && (
                <Link to={read} className="ml-auto text-xs">
                  Revise {TOPIC[r.topic]} →
                </Link>
              )}
            </div>
            {r.covers && <p className="text-sm text-ink-3">{r.covers}</p>}
            {r.questions.length > 0 && (
              <ul className="flex flex-col gap-1.5 text-sm text-ink-2">
                {r.questions.map((q, j) => (
                  <PrepQuestion key={j} text={q.text} url={q.url} note={match?.(q.text)} />
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
