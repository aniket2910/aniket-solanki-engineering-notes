import { cx } from '../../../../shared/lib/cx';
import { FINISHES, type Finish } from '../../model/card';
import { FACE } from './finishes';

/** The three finishes as small swatches of the real card surface. */
export function FinishPicker({ value, onChange }: { value: Finish; onChange: (f: Finish) => void }) {
  return (
    <div role="radiogroup" aria-label="Card finish" className="grid grid-cols-3 gap-2">
      {FINISHES.map((f) => (
        <button
          key={f.id}
          type="button"
          role="radio"
          aria-checked={value === f.id}
          onClick={() => onChange(f.id)}
          className={cx(
            'flex flex-col items-center gap-1.5 rounded-m p-1.5 text-xs transition-colors',
            value === f.id ? 'bg-accent-soft text-ink ring-1 ring-accent' : 'text-ink-3 hover:bg-fill hover:text-ink',
          )}
        >
          <span className={cx('aspect-[1.75/1] w-full rounded-[7px] shadow-s ring-1 ring-black/10', FACE[f.id].bg)} />
          {f.name}
        </button>
      ))}
    </div>
  );
}
