import { AnimatePresence, motion } from 'motion/react';
import { cx } from '../../shared/lib/cx';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { Calendar } from './Calendar';
import { dateOf, isoOf } from './calendarDays';
import { CONTROL, hasWidth, type Sizing } from './control';
import { usePopover } from './usePopover';

type Props = Sizing & {
  /** "YYYY-MM-DD", or "YYYY-MM" when picking a month. */
  value?: string;
  onChange: (v: string | undefined) => void;
  mode?: 'day' | 'month';
  min?: string;
  /** Shows "Clear", for dates that may stay empty. */
  optional?: boolean;
  className?: string;
  'aria-label'?: string;
};

/** The one date field across the app: it opens a calendar in the app's own look, the same in every browser. */
export function DateInput({ value, onChange, mode = 'day', min, optional, compact, className, ...aria }: Props) {
  const pop = usePopover({ width: 290, height: 360 });
  const pick = (v: string | undefined) => {
    onChange(v);
    pop.hide();
  };
  const now = isoOf(new Date()).slice(0, mode === 'month' ? 7 : 10);
  const text = value && dateOf(value).toLocaleDateString('en-GB', mode === 'month' ? { month: 'long', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div ref={pop.root} className={cx('relative', hasWidth(className) ? '' : 'w-full', className)}>
      <button
        ref={pop.trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={pop.open}
        aria-label={aria['aria-label'] && `${aria['aria-label']}: ${text || 'not set'}`}
        onClick={() => (pop.open ? pop.hide() : pop.show())}
        className={cx(CONTROL, 'flex w-full cursor-pointer items-center justify-between gap-2 text-left whitespace-nowrap', compact ? 'py-1.5 text-xs' : 'py-2 text-sm', pop.open && 'border-accent ring-2 ring-accent-soft')}
      >
        <span className={cx('truncate', !text && 'text-ink-4')}>{text || (mode === 'month' ? 'Pick a month' : 'Pick a date')}</span>
        <Icon name="calendar" size={compact ? 13 : 15} className="shrink-0 text-ink-4" />
      </button>
      <AnimatePresence>
        {pop.open && (
          <motion.div
            role="dialog"
            aria-label="Calendar"
            {...pop.panel}
            initial={{ opacity: 0, y: pop.place.up ? 4 : -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className={cx('absolute z-40 rounded-m bg-surface p-3 shadow-island', pop.place.up ? 'bottom-full mb-1.5' : 'top-full mt-1.5', pop.place.right ? 'right-0' : 'left-0')}
          >
            <Calendar value={value} min={min} mode={mode} onPick={pick} />
            <div className="mt-2 flex justify-between border-t border-line pt-2">
              <Button small variant="ghost" disabled={!!min && now < min.slice(0, now.length)} onClick={() => pick(now)}>{mode === 'month' ? 'This month' : 'Today'}</Button>
              {optional && value && <Button small variant="ghost" onClick={() => pick(undefined)}>Clear</Button>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
