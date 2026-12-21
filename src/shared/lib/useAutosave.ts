import { useEffect, useRef } from 'react';

/**
 * Saves `value` a moment after it stops changing, so typing or dragging writes once instead of on
 * every keystroke. Nothing is written until the value differs from the one the page opened with
 * (or last saved), so opening a page never writes. `save` gets the value as it was when it settled.
 */
export function useAutosave<T>(value: T, save: (v: T) => void, delay = 450) {
  const key = JSON.stringify(value);
  const latest = useRef(save);
  const saved = useRef(key);
  useEffect(() => {
    latest.current = save;
  });
  useEffect(() => {
    if (key === saved.current) return;
    const t = window.setTimeout(() => {
      saved.current = key;
      latest.current(JSON.parse(key) as T);
    }, delay);
    return () => window.clearTimeout(t);
  }, [key, delay]);
}
