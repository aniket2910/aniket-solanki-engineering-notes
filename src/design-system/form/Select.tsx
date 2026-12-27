import { useId } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cx } from '../../shared/lib/cx';
import { Icon } from '../Icon';
import { CONTROL, hasWidth, type Sizing } from './control';
import { useListbox } from './useListbox';

export type SelectOption = { value: string; label: string };

type Props = Sizing & {
  value: string;
  options: SelectOption[];
  onChange: (v: string) => void;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
  id?: string;
  'aria-label'?: string;
};

/**
 * The one dropdown used across the app: a button that opens a styled list, so it looks the same
 * on every page and platform. Arrow keys, Home, End, Enter, Escape and type-to-jump all work.
 */
export function Select({ value, options, onChange, className, compact, disabled, placeholder = 'Choose…', id, ...aria }: Props) {
  const lb = useListbox(options, value, onChange);
  const listId = useId();
  const current = options.find((o) => o.value === value);
  const optionId = (i: number) => `${listId}-${i}`;

  return (
    <div ref={lb.root} className={cx('relative', hasWidth(className) ? '' : 'w-full', className)}>
      <button
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={lb.open}
        aria-controls={listId}
        aria-activedescendant={lb.open ? optionId(lb.active) : undefined}
        aria-label={aria['aria-label']}
        disabled={disabled}
        onClick={() => (lb.open ? lb.hide() : lb.show())}
        onKeyDown={lb.onKeyDown}
        className={cx(
          CONTROL,
          'flex w-full cursor-pointer items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-50',
          compact ? 'py-1.5 text-xs' : 'py-2 text-sm',
          lb.open && 'border-accent ring-2 ring-accent-soft',
        )}
      >
        <span className={cx('truncate', !current && 'text-ink-4')}>{current?.label ?? placeholder}</span>
        <Icon name="chevronDown" size={compact ? 13 : 15} className={cx('shrink-0 text-ink-4 transition-transform', lb.open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {lb.open && (
          <motion.ul
            ref={lb.list}
            id={listId}
            role="listbox"
            aria-label={aria['aria-label']}
            initial={{ opacity: 0, y: lb.up ? 4 : -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className={cx(
              'absolute left-0 z-40 max-h-64 w-max min-w-full max-w-80 overflow-auto rounded-m bg-surface p-1 shadow-island',
              lb.up ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
            )}
          >
            {options.map((o, i) => (
              <li
                key={o.value}
                id={optionId(i)}
                role="option"
                aria-selected={o.value === value}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => lb.setActive(i)}
                onClick={(e) => (e.preventDefault(), lb.choose(i))} // preventDefault: a wrapping <label> would reopen it
                className={cx(
                  'flex cursor-pointer items-center justify-between gap-3 rounded-sm px-2.5 py-1.5',
                  compact ? 'text-xs' : 'text-sm',
                  i === lb.active ? 'bg-fill text-ink' : 'text-ink-2',
                  o.value === value && 'font-medium text-ink',
                )}
              >
                <span className="truncate">{o.label}</span>
                {o.value === value && <Icon name="check" size={13} className="shrink-0 text-accent" />}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
