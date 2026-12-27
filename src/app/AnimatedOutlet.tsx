import { Suspense } from 'react';
import { motion } from 'motion/react';
import { useLocation, useOutlet } from 'react-router-dom';
import { pageMotion } from '../design-system/motion';
import { PageBoundary } from './PageBoundary';

// Pages that are layouts with their own tabs: switching tabs inside them keeps the layout mounted
// (its header, year switch and data stay put), so only a move to another page animates.
const LAYOUTS = [/^\/track(?=\/(targets|insights|journal|resume)?$|$)/];

/** The key that decides when the page is "new": the layout's path for its tabs, else the full path. */
export function pageKey(pathname: string): string {
  for (const layout of LAYOUTS) {
    const hit = layout.exec(pathname);
    if (hit) return hit[0];
  }
  return pathname;
}

/**
 * The routed page. The Suspense boundary sits outside the keyed page and stays mounted, and the router
 * wraps every navigation in a React transition: while the next page's code loads, React keeps the
 * current page on screen instead of showing an empty fallback. The fallback only shows on first load.
 */
export function AnimatedOutlet() {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <motion.div key={pageKey(pathname)} {...pageMotion} className="flex flex-1 flex-col">
        <PageBoundary>{outlet}</PageBoundary>
      </motion.div>
    </Suspense>
  );
}
