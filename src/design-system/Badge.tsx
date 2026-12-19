import type { ReactNode } from 'react';
import { cx } from '../shared/lib/cx';

/**
 * Every tag in the app comes from this one table, so a colour means the same thing everywhere:
 * accent good or done, warn in between, info in motion, danger ended badly, note due now.
 */
export type BadgeTone = 'accent' | 'neutral' | 'faint' | 'warn' | 'info' | 'danger' | 'note' | 'strong';

const TONES: Record<BadgeTone, string> = {
  accent: 'bg-accent-soft text-accent',
  neutral: 'bg-fill text-ink-2',
  faint: 'bg-fill text-ink-4',
  warn: 'bg-viz-2/15 text-viz-2',
  info: 'bg-viz-3/15 text-viz-3',
  danger: 'bg-danger/12 text-danger',
  note: 'bg-note text-note-ink',
  strong: 'bg-ink text-surface',
};

type Props = {
  tone?: BadgeTone;
  /** A leading dot marks a state (stage, fit, outcome); plain labels (skills, topics) go without. */
  dot?: boolean;
  title?: string;
  children: ReactNode;
};

export function Badge({ tone = 'neutral', dot, title, children }: Props) {
  return (
    <span title={title} className={cx('inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium', TONES[tone])}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
