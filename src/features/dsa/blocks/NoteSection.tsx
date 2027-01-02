import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { ease } from '../../../design-system/motion';

type Props = { id?: string; title: string; kicker?: string; children: ReactNode };

/** One block of a note page. Fades in as it scrolls into view. */
export function NoteSection({ id, title, kicker, children }: Props) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.35, ease }}
      className="flex scroll-mt-[calc(var(--header-h)+1.5rem)] flex-col gap-4 border-t border-line pt-10"
    >
      {kicker && <span className="text-xs font-semibold tracking-widest text-accent uppercase">{kicker}</span>}
      <h2 className="text-2xl font-semibold text-ink">{title}</h2>
      {children}
    </motion.section>
  );
}

export function SubHeading({ children }: { children: ReactNode }) {
  return <h3 className="mt-2 text-sm font-semibold text-ink">{children}</h3>;
}
