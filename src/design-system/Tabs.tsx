import { motion } from 'motion/react';
import type { KeyboardEvent } from 'react';
import { cx } from '../shared/lib/cx';
import { pillSpring } from './motion';

export type TabItem<T extends string> = { value: T; label: string; count?: number };
type Props<T extends string> = { id: string; label: string; value: T; tabs: TabItem<T>[]; onChange: (v: T) => void };

/**
 * Underlined section tabs for a detail page (the pattern Jira, Linear and GitHub use): one section
 * shows at a time, so the page stays short. Arrow keys move between tabs, as WAI-ARIA asks.
 */
export function Tabs<T extends string>({ id, label, value, tabs, onChange }: Props<T>) {
  const move = (e: KeyboardEvent, i: number) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = tabs[(i + step + tabs.length) % tabs.length];
    onChange(next.value);
    document.getElementById(`${id}-tab-${next.value}`)?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line pb-px">
      {tabs.map((t, i) => {
        const on = t.value === value;
        return (
          <button
            key={t.value}
            id={`${id}-tab-${t.value}`}
            type="button"
            role="tab"
            aria-selected={on}
            aria-controls={`${id}-panel`}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.value)}
            onKeyDown={(e) => move(e, i)}
            className={cx('relative -mb-px flex shrink-0 cursor-pointer items-center gap-2 px-3 py-2.5 text-sm font-medium transition-colors', on ? 'text-ink' : 'text-ink-3 hover:text-ink')}
          >
            {t.label}
            {t.count !== undefined && <span className={cx('rounded-full px-1.5 text-xs tabular-nums', on ? 'bg-ink text-surface' : 'bg-fill text-ink-4')}>{t.count}</span>}
            {on && <motion.span layoutId={`tabs-${id}`} transition={pillSpring} className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-ink" />}
          </button>
        );
      })}
    </div>
  );
}

/** The content under a Tabs row; pass the same id. */
export function TabPanel({ id, value, children }: { id: string; value: string; children: React.ReactNode }) {
  return (
    <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${value}`} className="pt-6">
      {children}
    </div>
  );
}
