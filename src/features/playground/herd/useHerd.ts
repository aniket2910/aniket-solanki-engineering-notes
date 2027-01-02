import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { simulate } from './simulate';
import { DEFAULTS, MODEL, NO_FIXES, type Cause, type Fixes, type Settings } from './types';

/** The 30 seconds of the run play in 10. */
const SPEED = 3;

/** The state of the lab: what is chosen, the two runs, and the moment on screen. */
export function useHerd() {
  const [cause, setCause] = useState<Cause>('hot');
  const [fixes, setFixes] = useState<Fixes>(NO_FIXES);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const input = useDeferredValue(useMemo(() => ({ cause, fixes, settings }), [cause, fixes, settings]));

  const base = useMemo(() => simulate(input.cause, NO_FIXES, input.settings), [input.cause, input.settings]);
  const run = useMemo(() => simulate(input.cause, input.fixes, input.settings), [input]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const passed = (now - last) * SPEED;
      last = now;
      setTime((t) => Math.min(MODEL.length, t + passed));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const ended = time >= MODEL.length;
  useEffect(() => {
    if (ended) setPlaying(false);
  }, [ended]);

  return {
    ...input,
    run,
    base,
    time,
    playing,
    ended,
    toggle: () => {
      if (ended) setTime(0);
      setPlaying((p) => !p);
    },
    seek: (t: number) => (setPlaying(false), setTime(t)),
    // Another cause is another story, so it starts from the beginning.
    setCause: (c: Cause) => (setCause(c), setTime(0), setPlaying(false)),
    setFix: (patch: Partial<Fixes>) => setFixes((f) => ({ ...f, ...patch })),
    setSetting: (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })),
    reset: () => (setFixes(NO_FIXES), setSettings(DEFAULTS), setTime(0), setPlaying(false)),
    /** The controls show the choice at once, even while the run is still being worked out. */
    chosen: { cause, fixes, settings },
  };
}
