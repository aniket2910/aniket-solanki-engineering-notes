import { useSyncExternalStore } from 'react';
import { safeStorage } from '../lib/safeStorage';

export type Theme = 'light' | 'dark';
const KEY = 'en:theme';

/** Follows the OS until the user picks a theme, then remembers the pick. */
function initialTheme(): Theme {
  const saved = safeStorage.get(KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// One store for the whole app, so the top bar and Settings never disagree.
let current: Theme = initialTheme();
const listeners = new Set<() => void>();
document.documentElement.dataset.theme = current;

function setTheme(next: Theme) {
  current = next;
  safeStorage.set(KEY, next);
  document.documentElement.dataset.theme = next;
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, () => current);
  const toggle = () => setTheme(theme === 'dark' ? 'light' : 'dark');
  return { theme, setTheme, toggle };
}
