import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { ease } from './motion';
import { Icon, type IconName } from './Icon';

type Props = { icon: IconName; title: string; children: ReactNode };

/** A calm, centred placeholder for a section with nothing in it yet. */
export function EmptyState({ icon, title, children }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1, transition: { duration: 0.35, ease } }}
      className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-line-strong px-6 py-16 text-center"
    >
      <span className="grid size-12 place-items-center rounded-full bg-accent-soft text-accent">
        <Icon name={icon} size={22} />
      </span>
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      <div className="max-w-md text-sm text-ink-3">{children}</div>
    </motion.div>
  );
}
