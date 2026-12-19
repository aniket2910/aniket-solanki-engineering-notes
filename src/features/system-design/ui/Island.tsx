import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';
import { IconButton } from './Button';

/** A floating surface over the canvas — the building block of the Excalidraw-like UI. */
export function Island({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('island', className)} {...rest} />;
}

export function Divider() {
  return <span className="island-divider" aria-hidden />;
}

interface SheetProps {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

/** Right-hand floating panel for details and editors. Shown only when there is something to show. */
export function Sheet({ title, subtitle, onClose, children }: SheetProps) {
  return (
    <Island className="sheet" role="complementary">
      <header className="sheet__head">
        <div className="sheet__titles">
          <div className="sheet__title">{title}</div>
          {subtitle && <div className="sheet__subtitle">{subtitle}</div>}
        </div>
        <IconButton icon="close" label="Close (Esc)" onClick={onClose} />
      </header>
      <div className="sheet__body">{children}</div>
    </Island>
  );
}
