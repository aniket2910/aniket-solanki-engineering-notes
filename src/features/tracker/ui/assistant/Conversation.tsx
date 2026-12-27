import { AnimatePresence, motion } from 'motion/react';
import { ease } from '../../../../design-system/motion';
import { cx } from '../../../../shared/lib/cx';
import type { Turn } from '../../model/assistantTypes';

const SHOWN = 6;

/** The last few turns: what you said on the right, the assistant's replies on the left. */
export function Conversation({ turns }: { turns: Turn[] }) {
  if (!turns.length) return null;
  const start = Math.max(0, turns.length - SHOWN);
  return (
    <ol aria-live="polite" className="flex flex-col gap-2">
      <AnimatePresence initial={false}>
        {turns.slice(start).map((t, i) => (
          <motion.li
            key={start + i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease } }}
            className={cx('max-w-[85%] rounded-lg px-3.5 py-2 text-sm', t.who === 'you' ? 'self-end bg-accent-soft text-ink' : 'self-start bg-fill text-ink-2')}
          >
            {t.text}
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}
