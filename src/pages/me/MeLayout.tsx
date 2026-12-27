import { motion } from 'motion/react';
import { NavLink, Outlet } from 'react-router-dom';
import { EmptyState } from '../../design-system/EmptyState';
import { Icon } from '../../design-system/Icon';
import { pillSpring } from '../../design-system/motion';
import { mePath } from '../../features/me/paths';
import { useTracker } from '../../features/tracker/store/useTracker';
import { SaveStatus } from '../../features/tracker/ui/layout/SaveStatus';
import { cx } from '../../shared/lib/cx';

const TABS = [
  { to: mePath.home, label: 'Profile', end: true },
  { to: mePath.journey, label: 'Journey', end: false },
  { to: mePath.experience, label: 'Experience', end: false },
  { to: mePath.skills, label: 'Skills', end: false },
  { to: mePath.answers, label: 'Answers', end: false },
  { to: mePath.resume, label: 'Resume', end: false },
  { to: mePath.card, label: 'Card', end: false },
];

/** Me: your own experience, skills, interview answers and resume. Private: it never leaves this machine. */
export default function MeLayout() {
  const state = useTracker();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-12 sm:py-16">
      <header className="flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex max-w-2xl flex-col gap-3">
            <span className="text-xs font-semibold tracking-widest text-accent uppercase">Me</span>
            <h1 className="text-4xl font-semibold text-ink sm:text-5xl">Your story, in one place.</h1>
            <p className="flex items-start gap-2 text-sm text-ink-3">
              <Icon name="lock" size={14} className="mt-0.5 shrink-0" />
              Private to you: your experience, answers and resume are stored in the database on this machine, never in the repo, and the web and desktop apps share them.
            </p>
          </div>
          {state.phase === 'ready' && <SaveStatus state={state} />}
        </div>
        <nav aria-label="Me sections" className="flex flex-wrap gap-1">
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end} className="relative rounded-full px-3.5 py-1.5 text-sm no-underline">
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="me-tab" transition={pillSpring} className="absolute inset-0 rounded-full bg-fill" />}
                  <span className={cx('relative', isActive ? 'text-ink' : 'text-ink-3 hover:text-ink')}>{t.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </header>
      {state.phase === 'loading' && <p className="text-sm text-ink-4">Loading your profile…</p>}
      {state.phase === 'error' && (
        <EmptyState icon="lock" title="Your profile could not load">
          {state.message}
        </EmptyState>
      )}
      {state.phase === 'ready' && <Outlet />}
    </div>
  );
}
