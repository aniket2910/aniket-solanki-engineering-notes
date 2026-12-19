import { useEffect, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ease } from './motion';
import { IconButton } from './IconButton';

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  /** When set, the drawer is a form and Enter in a field submits it. */
  onSubmit?: () => void;
  footer?: ReactNode;
  children: ReactNode;
};

/** A panel that slides in from the right for creating and editing, over a dimmed page. Esc closes it. */
export function Drawer({ open, title, onClose, onSubmit, footer, children }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.classList.add('overflow-hidden');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.classList.remove('overflow-hidden');
    };
  }, [open, onClose]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit?.();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <motion.div
            className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.form
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onSubmit={submit}
            initial={{ x: '100%' }}
            animate={{ x: 0, transition: { duration: 0.32, ease } }}
            exit={{ x: '100%', transition: { duration: 0.2, ease } }}
            className="relative flex h-full w-full max-w-xl flex-col border-l border-line bg-bg shadow-island"
          >
            <header className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="text-lg font-semibold text-ink">{title}</h2>
              <IconButton icon="close" label="Close" onClick={onClose} />
            </header>
            <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-6">{children}</div>
            {footer && <footer className="flex items-center justify-end gap-2 border-t border-line px-6 py-4">{footer}</footer>}
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}

/** A titled group of fields inside a drawer. */
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-3 text-xs font-semibold tracking-widest text-ink-4 uppercase">{title}</legend>
      {children}
    </fieldset>
  );
}
