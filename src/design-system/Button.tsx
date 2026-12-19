import type { ButtonHTMLAttributes } from 'react';
import { cx } from '../shared/lib/cx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-surface hover:opacity-90',
  secondary: 'border border-line-strong bg-surface text-ink hover:bg-fill',
  ghost: 'text-ink-3 hover:bg-fill hover:text-ink',
  danger: 'text-danger hover:bg-danger/10',
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; small?: boolean };

export function Button({ variant = 'secondary', small, className, type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-medium transition duration-150 active:scale-[0.98] disabled:cursor-default disabled:opacity-50',
        small ? 'px-3 py-1 text-xs' : 'px-4 py-2 text-sm',
        VARIANTS[variant],
        className,
      )}
      {...rest}
    />
  );
}
