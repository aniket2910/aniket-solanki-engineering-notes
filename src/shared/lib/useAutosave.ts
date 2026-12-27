import { useEffect, useRef } from 'react';

const waiting = new Set<() => void>();

/** Saves now whatever is still waiting on the open page. */
export const flushAutosaves = () => waiting.forEach((flush) => flush());

/**
 * Saves `value` a moment after it stops changing, so typing or dragging writes once instead of on
 * every keystroke. Nothing is written until the value differs from the one the page opened with
 * (or last saved), so opening a page never writes. Leaving the page saves what is still waiting. `save` gets the value as it was when it settled.
 * When `loaded` changes, the value was just loaded again (an undo), so it counts as saved.
 */
export function useAutosave<T>(value: T, save: (v: T) => void, loaded = 0, delay = 450) {
  const key = JSON.stringify(value);
  const latest = useRef(save);
  const saved = useRef(key);
  const current = useRef(key);
  const load = useRef(loaded);
  useEffect(() => {
    latest.current = save;
    current.current = key;
    if (load.current !== loaded) saved.current = key;
    load.current = loaded;
  });
  useEffect(() => {
    const flush = () => {
      if (current.current === saved.current) return;
      saved.current = current.current;
      latest.current(JSON.parse(current.current) as T);
    };
    waiting.add(flush);
    return () => {
      waiting.delete(flush);
      flush();
    };
  }, []);
  useEffect(() => {
    if (key === saved.current) return;
    const t = window.setTimeout(() => {
      if (key === saved.current) return;
      saved.current = key;
      latest.current(JSON.parse(key) as T);
    }, delay);
    return () => window.clearTimeout(t);
  }, [key, delay]);
}
