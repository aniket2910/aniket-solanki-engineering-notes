import type { Variants } from 'motion/react';

/** One easing curve for the whole app: quick start, soft landing. */
export const ease = [0.2, 0.8, 0.2, 1] as const;

/**
 * A new page settles in: a short rise from slightly faded. It never starts from fully transparent and
 * has no exit, so there is no moment where the screen is empty between two pages.
 */
export const pageMotion = {
  initial: { opacity: 0.6, y: 6 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.2, ease } },
};

export const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } },
};

export const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease } },
};

export const pillSpring = { type: 'spring', stiffness: 500, damping: 40 } as const;
