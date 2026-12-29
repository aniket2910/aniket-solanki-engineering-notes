import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Icon } from '../design-system/Icon';
import { IconButton } from '../design-system/IconButton';
import { hasPathBar } from '../features/path-bar/path';
import { useCommandPalette } from '../features/search/useCommandPalette';
import { useTheme } from '../shared/hooks/useTheme';
import { cx } from '../shared/lib/cx';
import { whenIdle } from '../shared/lib/whenIdle';
import { AnimatedOutlet } from './AnimatedOutlet';
import { Brand } from './Brand';
import { NAV, REPO_URL } from './config';
import { NavItem } from './NavItem';
import { preloadPages } from './routes';

const CommandPalette = lazy(() => import('../features/search/CommandPalette').then((m) => ({ default: m.CommandPalette })));

const PathBar = lazy(() => import('../features/path-bar/PathBar'));

const DailyScout = lazy(() => import('../features/scout/ui/DailyScout'));

const END_LINK = 'size-8 place-items-center rounded-full text-ink-3 transition-colors duration-150 hover:bg-fill hover:text-ink';

const UndoCenter = lazy(() => import('../features/tracker/ui/layout/UndoCenter'));

/** Global frame: a quiet translucent bar and the routed page beneath it. */
export function Shell() {
  const { theme, toggle } = useTheme();
  const { pathname } = useLocation();
  const palette = useCommandPalette();
  const withPath = hasPathBar(pathname);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // Job Scout's daily run works from any page, but never slows the first one down.
  const [idle, setIdle] = useState(false);
  useEffect(() => whenIdle(() => setIdle(true)), []);

  // After the first page is on screen, fetch the other pages' code in the background.
  useEffect(() => whenIdle(() => void preloadPages()), []);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="app-titlebar sticky top-0 z-20 grid h-13 grid-cols-[1fr_auto_1fr] items-center border-b border-line bg-bg/80 px-5 backdrop-blur-xl backdrop-saturate-150">
        <Brand />
        <nav aria-label="Primary" className="flex gap-1">
          {NAV.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </nav>
        <div className="flex items-center gap-1 justify-self-end">
          <button type="button" onClick={palette.show} aria-label="Search (⌘K)" className="mr-1 hidden cursor-pointer items-center gap-2 rounded-full border border-line bg-surface py-1 pr-1.5 pl-3 text-sm text-ink-3 transition-colors hover:border-line-strong hover:text-ink sm:inline-flex">
            <Icon name="search" size={14} />
            Search
            <kbd className="rounded-full bg-fill px-1.5 font-mono text-[11px]">⌘K</kbd>
          </button>
          <IconButton icon="search" label="Search" onClick={palette.show} className="sm:hidden" />
          <a href={REPO_URL} target="_blank" rel="noreferrer" aria-label="GitHub repository" title="GitHub" className={`hidden sm:grid ${END_LINK}`}>
            <Icon name="github" size={17} />
          </a>
          <Link to="/settings" aria-label="Settings" title="Settings" className={`grid ${END_LINK}`}>
            <Icon name="sliders" size={17} />
          </Link>
          <IconButton icon={theme === 'dark' ? 'sun' : 'moon'} label={theme === 'dark' ? 'Switch to light' : 'Switch to dark'} onClick={toggle} />
        </div>
      </header>
      {withPath && (
        <div className="sticky top-13 z-[15] h-10 border-b border-line bg-bg/90 px-4 backdrop-blur-xl">
          <Suspense fallback={null}>
            <PathBar path={pathname} />
          </Suspense>
        </div>
      )}
      <main className={cx('flex flex-1 flex-col', withPath && 'with-path-bar')}>
        <AnimatedOutlet />
      </main>
      {idle && (
        <Suspense fallback={null}>
          <DailyScout />
          <UndoCenter />
        </Suspense>
      )}
      {palette.open && (
        <Suspense fallback={null}>
          <CommandPalette onClose={palette.close} />
        </Suspense>
      )}
    </div>
  );
}
