import { motion } from 'motion/react';
import { pillSpring } from '../../../../design-system/motion';
import { cx } from '../../../../shared/lib/cx';

type Props = { years: number[]; value: number; onChange: (y: number) => void };

/**
 * The tracker is grouped by year, and the years come from the records' own dates: an
 * application filed in 2027 makes 2027 appear here. Nothing to add by hand.
 */
export function YearSwitch({ years, value, onChange }: Props) {
  const shown = years.includes(value) ? years : [...years, value].sort((a, b) => b - a);
  if (shown.length < 2) return <span className="px-1 text-sm font-medium text-ink-3 tabular-nums">{value}</span>;
  return (
    <div role="radiogroup" aria-label="Year" className="inline-flex max-w-full overflow-x-auto rounded-full bg-fill p-1">
      {shown.map((y) => (
        <button
          key={y}
          type="button"
          role="radio"
          aria-checked={y === value}
          onClick={() => onChange(y)}
          className={cx('relative cursor-pointer rounded-full px-4 py-1.5 text-sm tabular-nums transition-colors', y === value ? 'text-ink' : 'text-ink-3 hover:text-ink')}
        >
          {y === value && <motion.span layoutId="year-pill" transition={pillSpring} className="absolute inset-0 rounded-full bg-surface shadow-s" />}
          <span className="relative">{y}</span>
        </button>
      ))}
    </div>
  );
}
