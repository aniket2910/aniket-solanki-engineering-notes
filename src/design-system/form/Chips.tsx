import { cx } from '../../shared/lib/cx';
import { Icon } from '../Icon';

type Option<T extends string> = { value: T; label: string };

const CHIP = 'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors duration-150';
const ON = 'border-accent bg-accent-soft text-accent';
const OFF = 'border-line-strong text-ink-3 hover:border-ink-4 hover:text-ink';

/** Pick any number of options. */
export function MultiChips<T extends string>({ label, options, value, onChange }: { label: string; options: Option<T>[]; value: T[]; onChange: (v: T[]) => void }) {
  const toggle = (v: T) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button key={o.value} type="button" aria-pressed={on} onClick={() => toggle(o.value)} className={cx(CHIP, on ? ON : OFF)}>
            {on && <Icon name="check" size={12} strokeWidth={2.2} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Pick one option, or none (click the picked one again to clear). */
export function SingleChips<T extends string>({ label, options, value, onChange }: { label: string; options: Option<T>[]; value?: T; onChange: (v: T | undefined) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value === value ? undefined : o.value)} className={cx(CHIP, o.value === value ? ON : OFF)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Three-way answer for a yes/no question that may not be known yet. */
export function YesNo({ label, value, onChange, yes = 'Yes', no = 'No' }: { label: string; value?: boolean; onChange: (v: boolean | undefined) => void; yes?: string; no?: string }) {
  const pick = (v: boolean) => onChange(value === v ? undefined : v);
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-sm text-ink-2">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex shrink-0 gap-1">
        <button type="button" role="radio" aria-checked={value === true} onClick={() => pick(true)} className={cx(CHIP, 'py-0.5', value === true ? ON : OFF)}>
          {yes}
        </button>
        <button type="button" role="radio" aria-checked={value === false} onClick={() => pick(false)} className={cx(CHIP, 'py-0.5', value === false ? 'border-danger text-danger' : OFF)}>
          {no}
        </button>
      </div>
    </div>
  );
}
