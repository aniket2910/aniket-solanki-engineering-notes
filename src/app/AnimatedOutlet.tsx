import { Suspense } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocation, useOutlet } from 'react-router-dom';
import { pageMotion } from '../design-system/motion';

/** The routed page, cross-fading on navigation. Pages are lazy, so each waits quietly while it loads. */
export function AnimatedOutlet() {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={pathname} {...pageMotion} className="flex flex-1 flex-col">
        <Suspense fallback={<div className="min-h-[60vh]" />}>{outlet}</Suspense>
      </motion.div>
    </AnimatePresence>
  );
}
