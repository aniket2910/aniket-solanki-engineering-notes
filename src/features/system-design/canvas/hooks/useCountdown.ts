import { useEffect, useState } from 'react';

/** Interview phases for a 45-minute round, by minutes remaining. */
const PHASES: [number, string][] = [
  [40, 'Requirements'],
  [30, 'Estimates & API'],
  [10, 'Design & deep dive'],
  [0, 'Wrap-up'],
];

export function useCountdown(minutes = 45) {
  const total = minutes * 60;
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setLeft((s) => (s <= 1 ? (setRunning(false), 0) : s - 1)), 1000);
    return () => clearInterval(timer);
  }, [running]);

  const phase = PHASES.find(([min]) => left > min * 60)?.[1] ?? 'Time';
  const clock = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;

  return {
    clock,
    phase,
    running,
    started: left < total,
    low: left < 5 * 60,
    toggle: () => setRunning((r) => !r),
    reset: () => {
      setRunning(false);
      setLeft(total);
    },
  };
}
