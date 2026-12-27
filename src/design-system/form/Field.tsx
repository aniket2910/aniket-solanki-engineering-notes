import type { ComponentProps, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { cx } from '../../shared/lib/cx';
import { sized, type Sizing } from './control';

export { CONTROL } from './control';
export { DateInput } from './DateInput';
export { TimeInput } from './TimeInput';
export { Select, type SelectOption } from './Select';

type FieldProps = { label: string; hint?: string; className?: string; children: ReactNode };

/** A label above one control, with an optional quiet hint below. */
export function Field({ label, hint, className, children }: FieldProps) {
  return (
    <label className={cx('flex flex-col gap-1.5', className)}>
      <span className="text-xs font-medium text-ink-3">{label}</span>
      {children}
      {hint && <span className="text-xs text-ink-4">{hint}</span>}
    </label>
  );
}

/** React 19 passes `ref` as a prop, so a caller can focus it. */
export function TextInput({ className, compact, ...rest }: ComponentProps<'input'> & Sizing) {
  return <input className={sized(className, compact)} {...rest} />;
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(sized(className), /(^|\s)min-h-/.test(className ?? '') ? '' : 'min-h-24', 'resize-y leading-relaxed')} {...rest} />;
}

/** Number input that keeps "empty" as undefined instead of 0. */
export function NumberInput({ value, onChange, ...rest }: { value?: number; onChange: (v: number | undefined) => void } & Sizing & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return (
    <TextInput
      type="number"
      inputMode="numeric"
      min={0}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
      {...rest}
    />
  );
}
