import { LEVELS } from '../../dsa/progress/levels';
import type { Rating } from '../../dsa/progress/types';
import { cx } from '../../../shared/lib/cx';

type Props = { label: string; value?: Rating; onPick: (r: Rating) => void; small?: boolean; /** Show the number keys, on pages that listen for them. */ keys?: boolean };

/** The four levels as buttons. Large ones also say what each word means and its number key. */
export function LevelButtons({ label, value, onPick, small, keys }: Props) {
  return (
    <div role="group" aria-label={label} className={cx('grid gap-2', small ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4')}>
      {LEVELS.map((l, i) => (
        <button
          key={l.r}
          type="button"
          aria-pressed={value === l.r}
          title={small ? l.means : undefined}
          onClick={() => onPick(l.r)}
          className={cx(
            'flex cursor-pointer flex-col rounded-m border bg-surface transition duration-150 hover:border-line-strong active:scale-[0.98]',
            small ? 'items-center px-3 py-1.5 text-center' : 'gap-0.5 px-4 py-3 text-left',
            value === l.r ? 'border-accent text-accent' : 'border-line text-ink',
          )}
        >
          <span className="flex w-full items-center justify-between gap-2 text-sm font-medium">
            <span className={cx(small && 'w-full')}>{l.label}</span>
            {keys && <kbd className="font-mono text-xs text-ink-4">{i + 1}</kbd>}
          </span>
          {!small && <span className="text-xs text-ink-3">{l.means}</span>}
        </button>
      ))}
    </div>
  );
}
