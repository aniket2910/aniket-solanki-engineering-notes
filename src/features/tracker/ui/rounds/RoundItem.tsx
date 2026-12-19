import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Badge } from '../../../../design-system/Badge';
import { Icon } from '../../../../design-system/Icon';
import { IconButton } from '../../../../design-system/IconButton';
import { ease } from '../../../../design-system/motion';
import { cx } from '../../../../shared/lib/cx';
import { duration } from '../../model/roundPlan';
import { ROUND_KIND, TOPIC, WENT } from '../../model/rounds';
import type { Round } from '../../model/types';
import { shortDate } from '../options';

const OUTCOME = { pending: 'neutral', passed: 'accent', failed: 'danger' } as const;
const OUTCOME_LABEL = { pending: 'Pending', passed: 'Passed', failed: 'Not passed' };
const WENT_DOT = { strong: 'bg-accent', ok: 'bg-viz-2', weak: 'bg-danger' };

type Props = { round: Round; stories: string[]; onEdit: () => void; onRemove: () => void; onDebrief?: () => void; extra?: ReactNode };

/** One round in a line; open it for the questions, the feedback and your reflection. */
export function RoundItem({ round: r, stories, onEdit, onRemove, onDebrief, extra }: Props) {
  const [open, setOpen] = useState(false);
  const hasMore = r.questions.length > 0 || r.feedback || r.reflection || stories.length > 0 || !!extra;
  return (
    <li className="rounded-m border border-line">
      <div className="flex items-center gap-3 px-4 py-3">
        <button type="button" onClick={() => setOpen(!open)} disabled={!hasMore} aria-expanded={open} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left disabled:cursor-default">
          <span className="w-14 shrink-0 text-xs text-ink-4 tabular-nums">{shortDate(r.on)}</span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-ink">
              {ROUND_KIND[r.kind]}
              {r.title && <span className="font-normal text-ink-3"> · {r.title}</span>}
            </span>
            <span className="block text-xs text-ink-4">
              {[r.time, duration(r.minutes, r.plannedMinutes), r.interviewer, r.questions.length ? `${r.questions.length} question${r.questions.length === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ')}
            </span>
          </span>
          {hasMore && <Icon name="chevronRight" size={14} className={cx('ml-auto shrink-0 text-ink-4 transition-transform', open && 'rotate-90')} />}
        </button>
        <Badge dot tone={OUTCOME[r.outcome]}>
          {OUTCOME_LABEL[r.outcome]}
        </Badge>
        {onDebrief && <IconButton icon="spark" label="Debrief this round" onClick={onDebrief} small />}
        <IconButton icon="pencil" label="Edit round" onClick={onEdit} small />
        <IconButton icon="trash" label="Delete round" onClick={onRemove} small />
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1, transition: { duration: 0.25, ease } }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="flex flex-col gap-4 border-t border-line px-4 py-4">
              {r.questions.length > 0 && (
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
              )}
              {r.feedback && <Note label="Their feedback" text={r.feedback} />}
              {r.reflection && <Note label="Your reflection" text={r.reflection} />}
              {stories.length > 0 && <Note label="Stories you told" text={stories.join(' · ')} />}
              {extra}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function Note({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-ink-4">{label}</p>
      <p className="text-sm whitespace-pre-wrap text-ink-2">{text}</p>
    </div>
  );
}
