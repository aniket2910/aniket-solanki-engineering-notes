import type { ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';

/** Small segmented choice used inside widgets. */
export function Choice<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="w-choice" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={o.id === value} className={cx(o.id === value && 'is-on')} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Controls({ children }: { children: ReactNode }) {
  return <div className="w-controls">{children}</div>;
}

export function Note({ children, tone }: { children: ReactNode; tone?: 'good' | 'bad' }) {
  return <p className={cx('w-note', tone && `w-note--${tone}`)}>{children}</p>;
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="w-stat">
      <span className="w-stat__label">{label}</span>
      <span className="w-stat__value">{value}</span>
      {hint && <span className="w-stat__hint">{hint}</span>}
    </div>
  );
}
