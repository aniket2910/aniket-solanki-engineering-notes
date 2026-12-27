import { cx } from '../../../shared/lib/cx';

/** "▲ 12 (4%)" or "▼ 3". The arrow carries the meaning too, so it does not depend on colour. */
export function Change({ by, from }: { by: number; from?: number }) {
  const share = from ? Math.round((by / from) * 100) : 0;
  return (
    <span className={cx('font-medium tabular-nums', by > 0 ? 'text-accent' : by < 0 ? 'text-danger' : 'text-ink-3')}>
      <span aria-hidden>{by > 0 ? '▲ ' : by < 0 ? '▼ ' : ''}</span>
      <span className="sr-only">{by > 0 ? 'Up ' : by < 0 ? 'Down ' : ''}</span>
      {by ? Math.abs(by) : 'No change'}
      {by !== 0 && share !== 0 && ` (${Math.abs(share)}%)`}
    </span>
  );
}
