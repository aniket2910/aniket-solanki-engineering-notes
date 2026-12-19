import { useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cx } from '../../shared/lib/cx';
import { Icon } from '../Icon';

type Props = { value: string[]; onChange: (v: string[]) => void; placeholder?: string; label: string };

/** Free-text list: type and press Enter (or a comma) to add, Backspace on an empty box removes the last one. */
export function TagInput({ value, onChange, placeholder, label }: Props) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const parts = draft.split(',').map((s) => s.trim()).filter(Boolean);
    const fresh = parts.filter((p) => !value.some((v) => v.toLowerCase() === p.toLowerCase()));
    if (fresh.length) onChange([...value, ...fresh]);
    setDraft('');
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add();
    } else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-m border border-line-strong bg-surface px-2 py-1.5 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent-soft">
      <AnimatePresence initial={false}>
        {value.map((v) => (
          <motion.span
            key={v}
            layout
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="inline-flex items-center gap-1 rounded-full bg-fill py-0.5 pr-1 pl-2.5 text-xs text-ink-2"
          >
            {v}
            <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))} className="grid size-4 cursor-pointer place-items-center rounded-full text-ink-4 hover:bg-fill-strong hover:text-ink">
              <Icon name="close" size={10} strokeWidth={2} />
            </button>
          </motion.span>
        ))}
      </AnimatePresence>
      <input
        aria-label={label}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKey}
        onBlur={add}
        placeholder={value.length ? '' : placeholder}
        className={cx('min-w-24 flex-1 bg-transparent px-1 py-0.5 text-sm text-ink placeholder:text-ink-4 focus:outline-none')}
      />
    </div>
  );
}
