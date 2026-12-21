import { Badge } from '../../../../design-system/Badge';
import { Icon, type IconName } from '../../../../design-system/Icon';
import { IconButton } from '../../../../design-system/IconButton';
import { cx } from '../../../../shared/lib/cx';
import type { Round, TimelineEvent } from '../../model/types';
import { ClampText } from './ClampText';

const LOOK: Record<TimelineEvent['kind'], { icon: IconName; className: string }> = {
  created: { icon: 'plus', className: 'bg-fill text-ink-4' },
  status: { icon: 'route', className: 'bg-accent-soft text-accent' },
  note: { icon: 'note', className: 'bg-viz-3/15 text-viz-3' },
  round: { icon: 'calendar', className: 'bg-viz-2/15 text-viz-2' },
};
const OUTCOME = { pending: ['neutral', 'Pending'], passed: ['accent', 'Passed'], failed: ['danger', 'Not passed'] } as const;

type Props = { event: TimelineEvent; round?: Round; past: boolean; onOpenRound?: (id: string) => void; onRemove?: () => void };

/** One entry in the activity feed. A round entry carries its outcome and feedback, and opens the round. */
export function ActivityItem({ event: e, round, past, onOpenRound, onRemove }: Props) {
  const look = LOOK[e.kind];
  return (
    <li className="group relative flex gap-3 pb-5 last:pb-0">
      <span className={cx('z-10 grid size-7 shrink-0 place-items-center rounded-full ring-4 ring-surface', look.className)}>
        <Icon name={look.icon} size={13} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-0.5">
        {e.kind === 'note' ? (
          <ClampText text={e.text} className="text-base leading-relaxed text-ink" />
        ) : (
          <p className="text-base text-ink-2">{e.text}</p>
        )}
        {round && (
          <div className="flex flex-wrap items-center gap-2">
            <Badge dot tone={OUTCOME[round.outcome][0]}>
              {OUTCOME[round.outcome][1]}
            </Badge>
            {round.feedback && <span className="line-clamp-1 min-w-0 text-sm text-ink-3">Feedback: {round.feedback}</span>}
            {onOpenRound && (
              <button type="button" onClick={() => onOpenRound(round.id)} className="cursor-pointer text-sm font-medium text-accent hover:underline">
                {past && !round.feedback ? 'Add feedback →' : 'Open round →'}
              </button>
            )}
          </div>
        )}
      </div>
      {onRemove && <IconButton icon="trash" label="Delete note" onClick={onRemove} small className="opacity-0 group-hover:opacity-100 focus:opacity-100" />}
    </li>
  );
}
