import { useState, type KeyboardEvent } from 'react';
import { motion } from 'motion/react';
import { cx } from '../../shared/lib/cx';

type Props = { label: string; value: number; min: number; max: number; step: number; show: string; hint?: string; onChange: (v: number) => void };

const KEYS: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -4, PageUp: 4 };
const FOLLOW = { type: 'spring', stiffness: 1400, damping: 80 } as const;
const SETTLE = { type: 'spring', stiffness: 420, damping: 30 } as const;

/**
 * A slider with its name and value above it. The handle follows your finger exactly and settles on
 * the nearest step when you let go. A real range input lies on top, so screen readers and keys work.
 */
export function Range({ label, value, min, max, step, show, hint, onChange }: Props) {
  const [drag, setDrag] = useState<number>();
  const [held, setHeld] = useState(false);
  const snap = (v: number) => Math.min(max, Math.max(min, Number((min + Math.round((v - min) / step) * step).toFixed(6))));
  const put = (v: number) => {
    const next = snap(v);
    if (next !== value) onChange(next);
  };
  const share = max > min ? Math.min(1, Math.max(0, ((drag ?? value) - min) / (max - min))) * 100 : 0;
  const spring = held ? FOLLOW : SETTLE;
  const release = () => {
    setHeld(false);
    setDrag(undefined);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const to = KEYS[e.key] ? value + KEYS[e.key] * step : { Home: min, End: max }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    put(to);
  };

  return (
    <label className="flex flex-col gap-1.5">
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-ink-3">{label}</span>
        <span className={cx('text-sm font-semibold tabular-nums transition-colors', held ? 'text-accent' : 'text-ink')}>{show}</span>
      </span>
      <span className="relative mx-2.5 block h-7">
        <span className="absolute inset-x-0 top-1/2 -mx-2.5 h-1.5 -translate-y-1/2 rounded-full bg-fill" />
        <motion.span initial={false} animate={{ width: `${share}%` }} transition={spring} className="absolute top-1/2 left-0 -ml-2.5 box-content h-1.5 -translate-y-1/2 rounded-full bg-accent pl-2.5" />
        <motion.span initial={false} animate={{ left: `${share}%`, scale: held ? 1.2 : 1 }} transition={spring} className="absolute top-1 -ml-2.5 size-5 rounded-full border border-line-strong bg-ink shadow-s" />
        <input
          type="range"
          value={drag ?? value}
          min={min}
          max={max}
          step="any"
          aria-valuetext={show}
          onPointerDown={() => setHeld(true)}
          onPointerUp={release}
          onPointerCancel={release}
          onBlur={release}
          onKeyDown={onKeyDown}
          onChange={(e) => {
            if (held) setDrag(Number(e.target.value));
            put(Number(e.target.value));
          }}
          className="absolute -inset-x-2.5 top-0 h-7 w-[calc(100%+1.25rem)] cursor-grab touch-pan-y opacity-0 active:cursor-grabbing"
        />
      </span>
      {hint && <span className="text-xs text-ink-4">{hint}</span>}
    </label>
  );
}
