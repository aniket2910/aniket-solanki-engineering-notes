import { cx } from '../../shared/lib/cx';

/** The look every text box and dropdown shares. */
export const CONTROL =
  'rounded-m border border-line-strong bg-surface px-3 text-ink placeholder:text-ink-4 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent-soft';

/** Width and size live here, not in callers' classes: two classes for one property do not override by order. */
export type Sizing = { compact?: boolean };

export const hasWidth = (className?: string) => /(^|\s)w-/.test(className ?? '');

export const sized = (className: string | undefined, compact?: boolean) =>
  cx(CONTROL, hasWidth(className) ? '' : 'w-full', compact ? 'py-1.5 text-xs' : 'py-2 text-sm', className);
