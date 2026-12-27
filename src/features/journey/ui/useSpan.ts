import { useCallback, useEffect, useRef, useState } from 'react';
import type { Span } from '../model/line';

const MS = 320;
const ease = (t: number) => 1 - (1 - t) ** 3;
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The window you look through. `set` moves it at once (dragging), `glide` moves it smoothly (buttons). */
export function useSpan(start: Span) {
  const [span, setSpan] = useState(start);
  const now = useRef(span);
  const frame = useRef(0);

  const put = useCallback((s: Span) => {
    now.current = s;
    setSpan(s);
  }, []);
  const set = useCallback((next: (s: Span) => Span) => {
    cancelAnimationFrame(frame.current);
    put(next(now.current));
  }, [put]);
  const glide = useCallback((to: Span) => {
    cancelAnimationFrame(frame.current);
    if (still()) return put(to);
    const [from, began] = [now.current, performance.now()];
    const step = (t: number) => {
      const k = ease(Math.min(1, Math.max(0, (t - began) / MS)));
      put(k === 1 ? to : { from: from.from + (to.from - from.from) * k, to: from.to + (to.to - from.to) * k });
      if (k < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [put]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return { span, set, glide };
}
