import { useEffect, useMemo, useRef } from 'react';
import { cx } from '../../../shared/lib/cx';
import { buildYear, level } from '../../dsa/stats/yearGrid';
import { activeLog, countText, type Days } from '../model/merge';
import type { Site } from '../model/types';

const [C, TOP] = [13, 18];
const FILL = ['fill-fill-strong', 'fill-accent/30', 'fill-accent/50', 'fill-accent/75', 'fill-accent'];
const SWATCH = ['bg-fill-strong', 'bg-accent/30', 'bg-accent/50', 'bg-accent/75', 'bg-accent'];

/** The last year, a square for each day. Press one to see what you did. */
export function YearGrid({ days, picked, onPick }: { days: Days; picked?: string; onPick: (day: string) => void }) {
  const { cols, months, end } = useMemo(() => buildYear(activeLog(days)), [days]);
  // On a phone the year is wider than the screen: open it on the latest weeks.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (box.current) box.current.scrollLeft = box.current.scrollWidth;
  }, []);
  const active = cols.flat().filter((d) => days[d]).length;
  const what = (d: string) => Object.entries(days[d]?.counts ?? {}).map(([place, n]) => countText(place as Site | 'app', n)).join(', ') || 'nothing logged';
  return (
    <div className="flex flex-col gap-3">
      <div ref={box} className="overflow-x-auto">
        <svg viewBox={`0 0 ${cols.length * C} ${7 * C + TOP}`} className="w-full min-w-170" role="img" aria-label={`${active} active days in the last year`}>
          {months.map((m, i) => m && <text key={i} x={i * C} y={11} className="fill-ink-4 text-[10px]">{m}</text>)}
          {cols.map((col, x) =>
            col.map((d, y) => d <= end && (
              <rect key={d} x={x * C + 1} y={y * C + TOP} width={C - 3} height={C - 3} rx={2.5} onClick={() => onPick(d)} className={cx('cursor-pointer', FILL[level(Math.ceil(days[d]?.units ?? 0))], d === picked ? 'stroke-ink stroke-[1.5]' : 'hover:stroke-ink-3')}>
                <title>{`${d}: ${what(d)}`}</title>
              </rect>
            )),
          )}
        </svg>
      </div>
      <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-4">
        {active} active days in the last year
        <span className="flex items-center gap-1" aria-hidden>Less {SWATCH.map((c) => <span key={c} className={cx('size-2.5 rounded-[3px]', c)} />)} More</span>
      </p>
    </div>
  );
}
