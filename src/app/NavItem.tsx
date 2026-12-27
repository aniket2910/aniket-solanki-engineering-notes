import { motion } from 'motion/react';
import { NavLink } from 'react-router-dom';
import { pillSpring } from '../design-system/motion';
import { cx } from '../shared/lib/cx';

/** A top-bar link. The active pill slides between links instead of jumping. */
export function NavItem({ to, label }: { to: string; label: string }) {
  return (
    <NavLink to={to} className="relative rounded-full px-2.5 py-1.5 sm:px-3.5 text-sm no-underline">
      {({ isActive }) => (
        <>
          {isActive && <motion.span layoutId="nav-pill" transition={pillSpring} className="absolute inset-0 rounded-full bg-fill" />}
          <span className={cx('relative transition-colors duration-150', isActive ? 'text-ink' : 'text-ink-3 hover:text-ink')}>{label}</span>
        </>
      )}
    </NavLink>
  );
}
