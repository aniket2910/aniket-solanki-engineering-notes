import { useEffect } from 'react';
import { motion } from 'motion/react';
import { Button } from '../../../../design-system/Button';
import { ease } from '../../../../design-system/motion';
import { COLUMNS, STATUS } from '../../model/status';
import type { Application, Status } from '../../model/types';

const ENDINGS = COLUMNS.find((c) => c.id === 'closed')!.statuses;

/** A card dropped on Closed: which way did it end? */
export function EndingChooser({ app, onPick }: { app: Application; onPick: (s: Status | null) => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onPick(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onPick]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 grid place-items-center bg-ink/20 p-6 backdrop-blur-sm"
      onMouseDown={() => onPick(null)}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`How did ${app.company} end?`}
        initial={{ opacity: 0, y: 8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.2, ease } }}
        className="flex w-full max-w-sm flex-col gap-4 rounded-lg bg-surface p-6 shadow-island"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div>
          <p className="text-xs font-semibold tracking-wide text-ink-4 uppercase">Close {app.company}</p>
          <h2 className="mt-1 text-lg font-semibold text-ink">How did it end?</h2>
        </div>
        <div className="flex flex-col gap-2">
          {ENDINGS.map((s, i) => (
            <Button key={s} autoFocus={i === 0} variant="secondary" onClick={() => onPick(s)}>
              {STATUS[s].label}
            </Button>
          ))}
        </div>
        <Button variant="ghost" small onClick={() => onPick(null)}>
          Cancel
        </Button>
      </motion.div>
    </motion.div>
  );
}
