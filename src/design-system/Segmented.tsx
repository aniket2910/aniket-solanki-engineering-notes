import { motion } from 'motion/react';
import { cx } from '../shared/lib/cx';
import { pillSpring } from './motion';

type Option<T extends string> = { value: T; label: string };
type Props<T extends string> = { id: string; label: string; value: T; options: Option<T>[]; onChange: (v: T) => void };

/** A pill switch for two to four choices. The highlight slides to the picked option. */
export function Segmented<T extends string>({ id, label, value, options, onChange }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-full bg-fill p-1 [scrollbar-width:none]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            'relative shrink-0 cursor-pointer rounded-full px-4 whitespace-nowrap py-1.5 text-sm transition-colors',
            o.value === value ? 'text-ink' : 'text-ink-3 hover:text-ink',
          )}
        >
          {o.value === value && (
            <motion.span layoutId={`seg-${id}`} transition={pillSpring} className="absolute inset-0 rounded-full bg-surface shadow-s" />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
