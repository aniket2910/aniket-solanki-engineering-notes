import { useMemo, useRef, type KeyboardEvent } from 'react';
import { cx } from '../../../shared/lib/cx';
import { useWidth } from '../../../shared/hooks/useWidth';
import { isoOf, timeTicks, valueTicks, type Point, type Span } from '../model/line';
import { shownIn, thin, type Value } from '../model/series';
import { labelsFor, markersFor } from './place';
import { useGestures } from './useGestures';

const H = 340;
const PAD = { top: 24, right: 44, bottom: 28, left: 2 };

type Props = {
  values: Value[];
  points: Point[];
  span: Span;
  full: Span;
  active?: Value;
  up: boolean;
  set: (next: (s: Span) => Span) => void;
  onHover: (v?: Value) => void;
  onPick: (v?: Value) => void;
  onZoom: (factor: number) => void;
};

/** The drawing: a value for every day, with a dot on the days something was achieved. */
export function GrowthLine({ values, points, span, full, active, up, set, onHover, onPick, onZoom }: Props) {
  const [box, w] = useWidth<HTMLDivElement>();
  const svg = useRef<SVGSVGElement>(null);
  const width = Math.max(0, w - PAD.left - PAD.right);
  const at = (day: number) => values[Math.min(values.length - 1, Math.max(0, Math.round(day) - values[0].day))];
  const near = (x: number) => at(span.from + (x / width) * (span.to - span.from));
  const gestures = useGestures({ svg, left: PAD.left, width, full, set, onHover: (x) => onHover(x === undefined ? undefined : near(x)), onPick: (x) => onPick(near(x)) });

  const shown = useMemo(() => shownIn(values, span), [values, span]);
  const all = shown.map((v) => v.value);
  const [min, max] = [all.reduce((a, b) => Math.min(a, b), Infinity), all.reduce((a, b) => Math.max(a, b), 0)];
  const air = Math.max(4, (max - min) * 0.08);
  const [low, high] = [Math.max(0, min - air), max + air];
  const base = H - PAD.bottom;
  const x = (day: number) => PAD.left + ((day - span.from) / (span.to - span.from)) * width;
  const y = (v: number) => PAD.top + (1 - (v - low) / (high - low)) * (base - PAD.top);
  const drawn = thin(shown, width);
  const line = drawn.map((v, i) => `${i ? 'L' : 'M'}${x(v.day).toFixed(1)} ${y(v.value).toFixed(1)}`).join('');
  const area = drawn.length ? `${line}V${base}H${x(drawn[0].day).toFixed(1)}Z` : '';
  // Achievements sit on the line, at the value of their day.
  const moments = points.filter((p) => p.kind !== 'study' && p.day >= span.from && p.day <= span.to).map((p) => ({ ...p, total: at(p.day).value }));

  const onKeyDown = (e: KeyboardEvent) => {
    const from = active?.day ?? shown.at(-1)?.day ?? 0;
    const step = e.shiftKey ? 7 : 1;
    const go: Record<string, () => void> = { ArrowLeft: () => onPick(at(from - (active ? step : 0))), ArrowRight: () => onPick(at(from + step)), '+': () => onZoom(0.6), '=': () => onZoom(0.6), '-': () => onZoom(1.6), Escape: () => onPick(undefined) };
    if (!go[e.key]) return;
    e.preventDefault();
    go[e.key]();
  };

  return (
    <div ref={box} className="w-full rounded-m has-[svg:focus-visible]:ring-2 has-[svg:focus-visible]:ring-accent-soft">
      {width > 0 && shown.length > 0 && (
        <svg ref={svg} width={w} height={H} role="group" tabIndex={0} aria-label={`Your value for each day from ${isoOf(Math.round(span.from))} to ${isoOf(Math.round(span.to))}. Left and right arrows move a day, with Shift a week. Plus and minus zoom.`} onKeyDown={onKeyDown} className="block cursor-crosshair outline-none! touch-pan-y select-none active:cursor-grabbing" {...gestures}>
          <defs>
            <linearGradient id="journey-fill" x1="0" y1="0" x2="0" y2="1" className={up ? 'text-accent' : 'text-danger'}>
              <stop offset="0" stopColor="currentColor" stopOpacity={0.22} />
              <stop offset="1" stopColor="currentColor" stopOpacity={0} />
            </linearGradient>
          </defs>
          <g className="fill-ink-4 text-[12px] tabular-nums" aria-hidden>
            {valueTicks(low, high).map((v) => (
              <g key={v}>
                <line x1={PAD.left} x2={PAD.left + width} y1={y(v)} y2={y(v)} className="stroke-line" />
                <text x={PAD.left + width + 8} y={y(v) + 4}>{v}</text>
              </g>
            ))}
            {timeTicks(span, Math.floor(width / 56)).filter((t) => x(t.day) >= 20).map((t) => <text key={t.day} x={x(t.day)} y={H - 6} textAnchor="middle">{t.label}</text>)}
          </g>
          <path d={area} fill="url(#journey-fill)" />
          {active && <line x1={x(active.day)} x2={x(active.day)} y1={PAD.top - 8} y2={base} strokeDasharray="3 3" className="stroke-ink-4" />}
          <path d={line} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className={up ? 'stroke-accent' : 'stroke-danger'} />
          {markersFor(moments, x).map((p) => <circle key={p.id} cx={x(p.day)} cy={y(p.total)} r={p.exact ? 5 : 4} strokeWidth={2} className={p.exact ? 'fill-ink stroke-surface' : 'fill-surface stroke-ink-3'} />)}
          {active && active.day >= span.from && <circle cx={x(active.day)} cy={y(active.value)} r={6} strokeWidth={2} className={cx('stroke-surface', active.change < 0 ? 'fill-danger' : 'fill-accent')} />}
          <g className="pointer-events-none fill-ink-2 text-[13px]" aria-hidden>
            {labelsFor(moments, x, y, PAD.left).map((l) => <text key={l.id} x={l.x} y={l.y} textAnchor={l.anchor}>{l.text}</text>)}
          </g>
        </svg>
      )}
    </div>
  );
}
