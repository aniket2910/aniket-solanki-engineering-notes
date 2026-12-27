import { AnimatePresence, motion } from 'motion/react';
import { IconButton } from '../../../../design-system/IconButton';
import { cx } from '../../../../shared/lib/cx';
import { UndoButtons } from './UndoButtons';
import { dismissMessage, type TrackerState } from '../../store/useTracker';

/** Where the data is going, and whether the last save made it. */
export function SaveStatus({ state }: { state: TrackerState }) {
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex items-center gap-2">
        <UndoButtons />
        <span className="inline-flex items-center gap-2 text-xs text-ink-4" title={`Saved to ${state.where}`}>
          <span className={cx('size-1.5 rounded-full', state.saving ? 'animate-pulse bg-ink-4' : 'bg-accent')} />
          {state.saving ? 'Saving…' : `Saved to ${state.where}`}
        </span>
      </div>
      <AnimatePresence>
        {state.message && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex max-w-sm items-center gap-2 rounded-m bg-note py-1.5 pr-1 pl-3 text-xs text-note-ink"
          >
            {state.message}
            <IconButton icon="close" label="Dismiss" onClick={dismissMessage} small />
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
