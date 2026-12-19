import { AnimatePresence, motion } from 'motion/react';
import { IconButton } from '../../../../design-system/IconButton';
import { cx } from '../../../../shared/lib/cx';
import { dismissMessage, type TrackerState } from '../../store/useTracker';

/** Where the data is going, and whether the last save made it. */
export function SaveStatus({ state }: { state: TrackerState }) {
  const local = state.kind === 'browser';
  return (
    <div className="flex flex-col items-end gap-2">
      <span className={cx('inline-flex items-center gap-2 text-xs', local ? 'text-viz-2' : 'text-ink-4')} title={`Saved to ${state.where}`}>
        <span className={cx('size-1.5 rounded-full', state.saving ? 'animate-pulse bg-ink-4' : local ? 'bg-viz-2' : 'bg-accent')} />
        {state.saving ? 'Saving…' : local ? 'Saved in this browser only' : `Saved to ${state.where}`}
      </span>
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
