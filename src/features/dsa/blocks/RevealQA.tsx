import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { QA } from '@content/types.ts';
import { ease } from '../../../design-system/motion';
import { Markdown } from './Markdown';

/** A question with its answer hidden until clicked: say it out loud first. */
export function RevealQA({ item, forceOpen = false }: { item: QA; forceOpen?: boolean }) {
  const [open, setOpen] = useState(false);
  const shown = open || forceOpen;
  return (
    <div className="rounded-m border border-line bg-surface">
      <button
        type="button"
        aria-expanded={shown}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full cursor-pointer items-start justify-between gap-4 p-4 text-left font-medium text-ink"
      >
        <Markdown text={item.q} inline />
        <span className="shrink-0 text-xs text-accent">{shown ? 'Hide' : 'Answer'}</span>
      </button>
      <AnimatePresence initial={false}>
        {shown && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease }}
            className="overflow-hidden"
          >
            <div className="border-t border-line p-4 text-sm text-ink-2">
              <Markdown text={item.a} inline />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
