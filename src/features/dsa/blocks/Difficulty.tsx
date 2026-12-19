import { cx } from '../../../shared/lib/cx';

const TONE = { Easy: 'text-accent', Medium: 'text-viz-2', Hard: 'text-danger' } as const;

export function Difficulty({ level }: { level: keyof typeof TONE }) {
  return <span className={cx('text-xs font-medium', TONE[level])}>{level}</span>;
}
