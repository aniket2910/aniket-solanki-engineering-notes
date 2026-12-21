import type { ReactNode } from 'react';
import { Badge } from '../../../../design-system/Badge';
import { IconButton } from '../../../../design-system/IconButton';
import { cx } from '../../../../shared/lib/cx';
import { duration } from '../../model/roundPlan';
import { ROUND_KIND, TOPIC, WENT } from '../../model/rounds';
import type { Round } from '../../model/types';
import { ClampText } from '../detail/ClampText';
import { shortDate } from '../options';

const OUTCOME = { pending: ['neutral', 'Pending'], passed: ['accent', 'Passed'], failed: ['danger', 'Not passed'] } as const;
const WENT_DOT = { strong: 'bg-accent', ok: 'bg-viz-2', weak: 'bg-danger' };

type Props = { round: Round; stories: string[]; review?: ReactNode; onEdit: () => void; onRemove: () => void; onDebrief?: () => void };

/** The interview as you logged it: when, who, what they asked and how it went, their feedback and yours. */
export function LoggedRound({ round: r, stories, review, onEdit, onRemove, onDebrief }: Props) {
  const meta = [`${ROUND_KIND[r.kind]}`, shortDate(r.on), r.time, duration(r.minutes, r.plannedMinutes), r.interviewer].filter(Boolean).join(' · ');
  const empty = !r.questions.length && !r.feedback && !r.reflection;
  return (
    <section className="flex flex-col gap-4 rounded-m border border-line p-4">
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold text-ink">Your interview</h3>
        <Badge dot tone={OUTCOME[r.outcome][0]}>
          {OUTCOME[r.outcome][1]}
        </Badge>
        <span className="ml-auto flex gap-0.5">
          {onDebrief && <IconButton icon="spark" label="Debrief this round" onClick={onDebrief} small />}
          <IconButton icon="pencil" label="Edit round" onClick={onEdit} small />
          <IconButton icon="trash" label="Delete round" onClick={onRemove} small />
        </span>
      </header>
      <p className="-mt-2 text-sm text-ink-3">{meta}</p>
      {empty && (
        <button type="button" onClick={onEdit} className="cursor-pointer rounded-m border border-dashed border-line-strong px-4 py-3 text-left text-sm text-ink-3 hover:bg-fill">
          After the interview, add what they asked, how each went, and their feedback.
        </button>
      )}
      {r.questions.length > 0 && (
        <Block label="What they asked">
          <ul className="flex flex-col gap-2">
            {r.questions.map((q) => (
              <li key={q.id} className="flex items-start gap-2.5 text-sm">
                <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', q.went ? WENT_DOT[q.went] : 'bg-fill-strong')} title={q.went ? WENT[q.went] : 'Not rated'} />
                <span className="text-ink-2">
                  {q.text}
                  <span className="ml-2 text-xs text-ink-4">{TOPIC[q.topic]}</span>
                  {q.answer && <span className="block text-xs text-ink-3">You answered: {q.answer}</span>}
                </span>
              </li>
            ))}
          </ul>
        </Block>
      )}
      {r.feedback && (
        <Block label="Their feedback">
          <ClampText text={r.feedback} className="text-sm text-ink-2" />
        </Block>
      )}
      {r.reflection && (
        <Block label="Your reflection">
          <ClampText text={r.reflection} className="text-sm text-ink-2" />
        </Block>
      )}
      {stories.length > 0 && <Block label="Stories you told">{<p className="text-sm text-ink-2">{stories.join(' · ')}</p>}</Block>}
      {review}
    </section>
  );
}

function Block({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-semibold tracking-wide text-ink-4 uppercase">{label}</p>
      {children}
    </div>
  );
}
