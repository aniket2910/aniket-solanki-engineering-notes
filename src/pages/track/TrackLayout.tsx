import { motion } from 'motion/react';
import { NavLink, Outlet } from 'react-router-dom';
import { EmptyState } from '../../design-system/EmptyState';
import { pillSpring } from '../../design-system/motion';
import { cx } from '../../shared/lib/cx';
import { yearsOf } from '../../features/tracker/model/years';
import { trackPath } from '../../features/tracker/paths';
import { useTracker } from '../../features/tracker/store/useTracker';
import { setView, useTrackView } from '../../features/tracker/store/useTrackView';
import { AssistantPanel } from '../../features/tracker/ui/assistant/AssistantPanel';
import { Onboarding } from '../../features/tracker/ui/layout/Onboarding';
import { SaveStatus } from '../../features/tracker/ui/layout/SaveStatus';
import { YearSwitch } from '../../features/tracker/ui/layout/YearSwitch';

const TABS = [
  { to: trackPath.home, label: 'Applications', end: true },
  { to: trackPath.targets, label: 'Targets', end: false },
  { to: trackPath.insights, label: 'Insights', end: false },
  { to: trackPath.journal, label: 'Journal', end: false },
  { to: trackPath.resume, label: 'Resume', end: false },
];

/** Track: pick a year, then its applications or its targets. First run shows the onboarding instead. */
export default function TrackLayout() {
  const state = useTracker();
  const { year } = useTrackView();
  const fresh = state.phase === 'ready' && !state.data.onboarded;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-12 sm:py-16">
      <header className="flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex max-w-2xl flex-col gap-3">
            <span className="text-xs font-semibold tracking-widest text-accent uppercase">Track</span>
            <h1 className="text-4xl font-semibold text-ink sm:text-5xl">{fresh ? 'Your job search, year by year.' : 'Job search'}</h1>
          </div>
          {state.phase === 'ready' && <SaveStatus state={state} />}
        </div>
        {state.phase === 'ready' && !fresh && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <YearSwitch years={yearsOf(state.data)} value={year} onChange={(y) => setView({ year: y })} />
            <nav aria-label="Track sections" className="flex flex-wrap gap-1">
              {TABS.map((t) => (
                <NavLink key={t.to} to={t.to} end={t.end} className="relative rounded-full px-3.5 py-1.5 text-sm no-underline">
                  {({ isActive }) => (
                    <>
                      {isActive && <motion.span layoutId="track-tab" transition={pillSpring} className="absolute inset-0 rounded-full bg-fill" />}
                      <span className={cx('relative', isActive ? 'text-ink' : 'text-ink-3 hover:text-ink')}>{t.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </header>
      {state.phase === 'loading' && <p className="text-sm text-ink-4">Loading your tracker…</p>}
      {state.phase === 'error' && (
        <EmptyState icon="lock" title="The tracker could not load">
          {state.message}
        </EmptyState>
      )}
      {fresh && <Onboarding />}
      {state.phase === 'ready' && !fresh && <AssistantPanel year={year} />}
      {state.phase === 'ready' && !fresh && <Outlet />}
    </div>
  );
}
