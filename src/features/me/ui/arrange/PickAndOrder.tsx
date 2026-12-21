import { AnimatePresence, motion } from 'motion/react';
import { Icon, type IconName } from '../../../../design-system/Icon';
import { IconButton } from '../../../../design-system/IconButton';
import { Sortable } from '../../../../design-system/Sortable';
import { toggleKey } from '../../model/arrange';

export type Choice = { key: string; title: string; detail?: string; icon?: IconName };

type Props = {
  choices: Choice[];
  /** The keys shown, in order; null shows every choice in its own order. */
  selected: string[] | null;
  onChange: (next: string[] | null) => void;
  label: string;
};

/** Pick what shows on this resume and drag it into order; what is left out waits below as chips. */
export function PickAndOrder({ choices, selected, onChange, label }: Props) {
  const every = choices.map((c) => c.key);
  const shown = (selected ?? every).filter((k) => every.includes(k));
  const left = choices.filter((c) => !shown.includes(c.key));
  const of = (k: string) => choices.find((c) => c.key === k)!;
  const toggle = (k: string) => onChange(toggleKey(shown, every, k));

  return (
    <div className="flex flex-col gap-2.5">
      <Sortable items={shown} onReorder={onChange} label={label} name={(k) => of(k).title}>
        {(k, handle) => {
          const c = of(k);
          return (
            <div className="group flex items-center gap-1.5 rounded-m border border-line bg-surface py-1.5 pr-1.5 pl-1 shadow-s transition-colors hover:border-line-strong">
              {handle}
              {c.icon && <Icon name={c.icon} size={14} className="shrink-0 text-ink-4" />}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium text-ink">{c.title}</span>
                {c.detail && <span className="truncate text-xs text-ink-4">{c.detail}</span>}
              </span>
              <IconButton icon="close" label={`Leave ${c.title} off this resume`} small onClick={() => toggle(k)} className="opacity-60 group-hover:opacity-100" />
            </div>
          );
        }}
      </Sortable>
      {!shown.length && <p className="text-xs text-ink-4">Nothing shows here yet: add something below.</p>}
      <AnimatePresence initial={false}>
        {left.length > 0 && (
          <motion.div layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="flex flex-wrap gap-1.5">
            {left.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => toggle(c.key)}
                className="flex items-center gap-1 rounded-full border border-dashed border-line-strong px-2.5 py-1 text-xs text-ink-3 transition-colors hover:border-accent hover:bg-accent-soft hover:text-ink"
              >
                <Icon name="plus" size={11} />
                {c.title}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      {selected && (
        <button type="button" onClick={() => onChange(null)} className="self-start text-xs text-ink-4 underline-offset-2 hover:text-ink hover:underline">
          Reset to everything, in the saved order
        </button>
      )}
    </div>
  );
}
