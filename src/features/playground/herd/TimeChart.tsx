import type { PointerEvent } from 'react';
import { useWidth } from '@/shared/hooks/useWidth';
import { cx } from '@/shared/lib/cx';
import { MODEL } from './types';

const H = 132;
const PAD = { top: 10, right: 8, bottom: 20, left: 44 };
const TICKS = [0, 10, 20, 30];
const short = (n: number) => (n >= 10_000 ? `${Number((n / 1000).toFixed(1))}K` : n.toLocaleString('en-US'));

/** The next round number, so the axis ends on 1, 2 or 5. */
function roundUp(n: number) {
  const power = 10 ** Math.floor(Math.log10(Math.max(n, 1)));
  return [1, 2, 5, 10].map((k) => k * power).find((v) => v >= n)!;
}

type Props = {
  title: string;
  unit: string;
  values: number[];
  /** The same run without fixes, drawn quietly behind. */
  before?: number[];
  /** The run is drawn up to this moment, in ms. */
  time: number;
  hover?: number;
  onHover: (time?: number) => void;
  tone: 'viz-2' | 'danger';
};

/** One measure over the 30 seconds. Both charts share the time line, so a spike can be compared. */
export function TimeChart({ title, unit, values, before, time, hover, onHover, tone }: Props) {
  const [box, w] = useWidth<HTMLDivElement>();
  const width = Math.max(0, w - PAD.left - PAD.right);
  const base = H - PAD.bottom;
  const top = roundUp(Math.max(10, ...values, ...(before ?? [])));
  const x = (ms: number) => PAD.left + (ms / MODEL.length) * width;
  const y = (v: number) => base - (v / top) * (base - PAD.top);
  const path = (list: number[]) => list.map((v, i) => `${i ? 'L' : 'M'}${x(i * MODEL.sample).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const seen = values.slice(0, Math.ceil(time / MODEL.sample));
  const line = path(seen);
  const at = Math.min(hover ?? time, time);
  const now = seen[Math.min(seen.length - 1, Math.floor(at / MODEL.sample))] ?? 0;
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const ms = ((e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left) / width) * MODEL.length;
    onHover(Math.max(0, Math.min(time, ms)));
  };

  return (
    <figure ref={box} className="min-w-0">
      <figcaption className="mb-1 flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-ink-2">{title}</span>
        <span className="text-ink-3 tabular-nums">
          <strong className="font-semibold text-ink">{Math.round(now).toLocaleString('en-US')}</strong> {unit} at {(at / 1000).toFixed(1)} s
        </span>
      </figcaption>
      {width > 0 && (
        <svg width={w} height={H} role="img" aria-label={`${title} over 30 seconds. Highest value so far: ${Math.round(Math.max(0, ...seen))} ${unit}.`} onPointerMove={move} onPointerLeave={() => onHover(undefined)} className="block touch-pan-y">
          <g className="fill-ink-4 text-[12px] tabular-nums" aria-hidden>
            {[0, top / 2, top].map((v) => (
              <g key={v}>
                <line x1={PAD.left} x2={PAD.left + width} y1={y(v)} y2={y(v)} className="stroke-line" />
                <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end">{short(v)}</text>
              </g>
            ))}
            {TICKS.map((t) => (
              <text key={t} x={x(t * 1000)} y={H - 4} textAnchor={t === 30 ? 'end' : t ? 'middle' : 'start'}>{t} s</text>
            ))}
          </g>
          {before && <path d={path(before)} fill="none" strokeWidth={1.5} strokeLinejoin="round" className="stroke-ink-4 opacity-60" />}
          <g className={cx(tone === 'danger' ? 'text-danger' : 'text-viz-2')}>
            {seen.length > 0 && <path d={`${line}V${base}H${x(0)}Z`} fill="currentColor" opacity={0.12} />}
            <path d={line} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {seen.length > 0 && (
              <>
                <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={base} className="stroke-line-strong" />
                <circle cx={x(at)} cy={y(now)} r={4} fill="currentColor" strokeWidth={2} className="stroke-surface" />
              </>
            )}
          </g>
        </svg>
      )}
    </figure>
  );
}
