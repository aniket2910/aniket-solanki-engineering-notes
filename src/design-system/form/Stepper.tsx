import { useEffect, useRef, useState } from 'react';
import { Icon, type IconName } from '../Icon';

type Props = { label: string; value: number; min?: number; max: number; step: number; unit: string; onChange: (v: number) => void };

/** A number with minus and plus. Hold a button to keep going, or type the number. */
export function Stepper({ label, value, min = 0, max, step, unit, onChange }: Props) {
  const [typed, setTyped] = useState<string>();
  const timer = useRef(0);
  const now = useRef(value);
  useEffect(() => {
    now.current = value;
  }, [value]);
  const stop = () => window.clearTimeout(timer.current);
  useEffect(() => stop, []);

  const put = (v: number) => {
    now.current = Math.min(max, Math.max(min, v));
    onChange(now.current);
  };
  const move = (by: number) => put(by > 0 ? (Math.floor(now.current / step) + 1) * step : (Math.ceil(now.current / step) - 1) * step);
  const hold = (by: number, wait = 380) => {
    move(by);
    timer.current = window.setTimeout(() => hold(by, 70), wait);
  };
  const button = (icon: IconName, by: number, off: boolean) => (
    <button
      type="button"
      aria-label={`${by > 0 ? 'More' : 'Less'}: ${label}`}
      disabled={off}
      onPointerDown={(e) => e.button === 0 && hold(by)}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onClick={(e) => e.detail === 0 && move(by)} // keyboard only: a press already moved it
      className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full bg-fill text-ink-2 transition duration-150 hover:text-ink active:scale-90 disabled:cursor-default disabled:opacity-30"
    >
      <Icon name={icon} size={14} strokeWidth={2} />
    </button>
  );

  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-0">
      <span className="text-sm text-ink-2">{label}</span>
      <div className="flex items-center gap-1.5">
        {button('minus', -1, value <= min)}
        <label className="flex w-20 items-baseline justify-center gap-1 rounded-m py-1 focus-within:bg-fill">
          <input
            inputMode="numeric"
            aria-label={`${label}, ${unit}`}
            value={typed ?? value}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setTyped(e.target.value.replace(/\D/g, '').slice(0, 4))}
            onBlur={() => {
              if (typed) put(Number(typed));
              setTyped(undefined);
            }}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
              e.preventDefault();
              setTyped(undefined);
              move(e.key === 'ArrowUp' ? 1 : -1);
            }}
            className="w-8 bg-transparent text-right text-sm font-semibold text-ink tabular-nums outline-none"
          />
          <span className="text-xs text-ink-4">{unit}</span>
        </label>
        {button('plus', 1, value >= max)}
      </div>
    </div>
  );
}
