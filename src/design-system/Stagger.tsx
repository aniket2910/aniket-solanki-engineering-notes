import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { itemVariants, listVariants } from './motion';

type Props = { className?: string; children: ReactNode };

/** A list whose items fade up one after another on mount. */
export function Stagger({ className, children }: Props) {
  return (
    <motion.ul variants={listVariants} initial="hidden" animate="show" className={className}>
      {children}
    </motion.ul>
  );
}

export function StaggerItem({ className, children }: Props) {
  return (
    <motion.li variants={itemVariants} className={className}>
      {children}
    </motion.li>
  );
}
