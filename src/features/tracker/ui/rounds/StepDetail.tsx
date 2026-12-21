import { Link } from 'react-router-dom';
import { Badge } from '../../../../design-system/Badge';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { useMatcher } from '../../../search/useMatcher';
import type { RoundStep } from '../../model/roundSteps';
import { TOPIC } from '../../model/rounds';
import { PrepQuestion } from '../ai/PrepQuestion';
import { ClampText } from '../detail/ClampText';
import { readPath } from '../topicLink';
import { useState, type ReactNode } from 'react';

const FIRST = 5;
const LEVEL = { easy: { tone: 'faint', label: 'Easy' }, medium: { tone: 'warn', label: 'Medium' }, hard: { tone: 'danger', label: 'Hard' } } as const;

type Props = { step: RoundStep; index: number; logged?: ReactNode; onLog: () => void };

/** One round: what to expect and the questions people reported (prep), with your own interview (or the button to log it) first. */
export function StepDetail({ step, index, logged, onLog }: Props) {
  const match = useMatcher();
  const [all, setAll] = useState(false);
  const p = step.prep;
  const read = p ? readPath(p.topic) : undefined;
  return (
    <article className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-wide text-ink-4 uppercase">Stage {index + 1}</p>
        <h3 className="text-xl font-semibold text-ink">{step.name}</h3>
        {p && (
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="faint">{TOPIC[p.topic]}</Badge>
            {p.difficulty && <Badge tone={LEVEL[p.difficulty].tone}>{LEVEL[p.difficulty].label}</Badge>}
            {p.minutes && <span className="text-xs text-ink-4">{p.minutes} min</span>}
            {read && (
              <Link to={read} className="ml-auto text-sm">
                Revise {TOPIC[p.topic]} →
              </Link>
            )}
          </div>
        )}
      </header>
      {logged ?? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-m border border-dashed border-line-strong px-4 py-3">
          <p className="text-sm text-ink-3">{step.state === 'done' ? 'Marked done in the prep. Log it to keep its questions and feedback.' : 'Not scheduled yet. Log it once you have a date.'}</p>
          <Button small variant="primary" onClick={onLog}>
            <Icon name="plus" size={13} />
            Log this round
          </Button>
        </div>
      )}
      {p?.covers && (
        <section className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold tracking-wide text-ink-4 uppercase">What to expect</p>
          <ClampText text={p.covers} lines={6} className="text-base leading-relaxed text-ink-2" />
        </section>
      )}
      {p && p.questions.length > 0 && (
        <section className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold tracking-wide text-ink-4 uppercase">Reported questions · {p.questions.length}</p>
          <ul className="flex flex-col gap-2 text-base text-ink-2">
            {(all ? p.questions : p.questions.slice(0, FIRST)).map((q, j) => (
              <PrepQuestion key={j} text={q.text} url={q.url} note={match?.(q.text)} />
            ))}
          </ul>
          {p.questions.length > FIRST && (
            <button type="button" onClick={() => setAll(!all)} className="cursor-pointer self-start text-sm font-medium text-accent hover:underline">
              {all ? 'Show fewer' : `Show all ${p.questions.length}`}
            </button>
          )}
        </section>
      )}
    </article>
  );
}
