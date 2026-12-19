import type { ReactNode } from 'react';
import { Meter, type MeterTone } from '../../../../design-system/Meter';

export type Bar = { key: string; label: ReactNode; n: number; note?: string };

/** Labelled bars against one maximum: the shape every insight shares. */
export function StatBars({ bars, max, tone = 'accent', empty }: { bars: Bar[]; max: number; tone?: MeterTone; empty: string }) {
  if (!bars.length) return <p className="text-sm text-ink-4">{empty}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {bars.map((b) => (
        <li key={b.key} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-ink-2">{b.label}</span>
            <span className="shrink-0 text-ink tabular-nums">
              {b.n}
              {b.note && <span className="ml-1.5 text-xs text-ink-4">{b.note}</span>}
            </span>
          </div>
          <Meter value={b.n} max={max} label={typeof b.label === 'string' ? b.label : b.key} size="sm" tone={tone} />
        </li>
      ))}
    </ul>
  );
}

export const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : '');
