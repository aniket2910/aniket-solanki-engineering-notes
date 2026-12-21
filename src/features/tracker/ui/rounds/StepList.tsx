import { Icon, type IconName } from '../../../../design-system/Icon';
import { cx } from '../../../../shared/lib/cx';
import type { RoundStep, StepState } from '../../model/roundSteps';
import { shortDate } from '../options';

const LOOK: Record<StepState, { icon?: IconName; className: string; label: string }> = {
  passed: { icon: 'check', className: 'bg-accent text-surface', label: 'Passed' },
  failed: { icon: 'close', className: 'bg-danger text-surface', label: 'Not passed' },
  done: { icon: 'check', className: 'bg-fill-strong text-ink-3', label: 'Done' },
  scheduled: { icon: 'calendar', className: 'bg-viz-2 text-surface', label: 'Scheduled' },
  upcoming: { className: 'border border-line-strong text-ink-4', label: 'Ahead' },
};

const short = (name: string) => name.replace(/\s*\([^)]*\)\s*/g, ' ').trim();

type Props = { steps: RoundStep[]; selected?: string; onSelect: (key: string) => void };

/** The loop as a vertical stepper: Round 1, 2, 3…, each with its state. Picking one shows it on the right. */
export function StepList({ steps, selected, onSelect }: Props) {
  return (
    <ol className="flex flex-col gap-1" aria-label="Rounds">
      {steps.map((s, i) => {
        const look = LOOK[s.state];
        const on = s.key === selected;
        return (
          <li key={s.key}>
            <button
              type="button"
              onClick={() => onSelect(s.key)}
              aria-current={on ? 'step' : undefined}
              className={cx('flex w-full cursor-pointer items-start gap-3 rounded-m px-3 py-2.5 text-left transition-colors', on ? 'bg-fill' : 'hover:bg-fill/60')}
            >
              <span className={cx('mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums', look.className)}>{look.icon ? <Icon name={look.icon} size={12} strokeWidth={2.4} /> : i + 1}</span>
              <span className="min-w-0">
                <span className={cx('line-clamp-2 text-sm', on ? 'font-semibold text-ink' : 'font-medium text-ink-2')}>{short(s.name)}</span>
                <span className="block text-xs text-ink-4">{s.round ? `${look.label} · ${shortDate(s.round.on)}` : look.label}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
