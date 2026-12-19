import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cx } from '@/shared/lib/cx';
import { Icon, type IconName } from '@/design-system/Icon';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: IconName;
}

export function Button({ variant = 'secondary', icon, className, children, ...rest }: ButtonProps) {
  return (
    <button type="button" className={cx('btn', `btn--${variant}`, className)} {...rest}>
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  /** Accessible name; also shown as a tooltip. */
  label: string;
  active?: boolean;
  tone?: 'default' | 'danger';
}

export function IconButton({ icon, label, active, tone = 'default', className, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cx('icon-btn', active && 'is-active', tone === 'danger' && 'is-danger', className)}
      {...rest}
    >
      <Icon name={icon} size={18} />
    </button>
  );
}

/** Apple-style text link with a trailing chevron: "Learn more ›". */
export function ArrowLink({ to, children, strong }: { to: string; children: ReactNode; strong?: boolean }) {
  return (
    <Link to={to} className={cx('arrow-link', strong && 'arrow-link--strong')}>
      {children}
      <Icon name="chevronRight" size={14} strokeWidth={2} />
    </Link>
  );
}

export function PillLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="btn btn--primary btn--pill">
      {children}
    </Link>
  );
}
