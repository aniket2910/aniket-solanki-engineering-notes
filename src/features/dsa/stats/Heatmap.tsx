import { dayTotal } from '../progress/dates';
import type { DayLog } from '../progress/types';
import { cx } from '../../../shared/lib/cx';
import { buildYear, describe, level, LEVEL_CLASS } from './yearGrid';

const CELL = 'size-2.5 rounded-[3px]';

export function Heatmap({ days }: { days: Record<string, DayLog> }) {
  const { cols, months, total, end } = buildYear(days);
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto pb-1">
        <div className="flex w-max flex-col gap-1">
          <div className="flex gap-[3px] text-[10px] text-ink-4">
            {months.map((m, i) => (
              <span key={i} className="w-2.5 overflow-visible whitespace-nowrap">
                {m}
              </span>
            ))}
          </div>
          <div role="img" aria-label={`${total} activities in the last year`} className="flex gap-[3px]">
            {cols.map((col, i) => (
              <div key={i} className="flex flex-col gap-[3px]">
                {col.map((d) => (
                  <span
                    key={d}
                    title={d > end ? undefined : describe(d, days[d])}
                    className={cx(CELL, d > end ? 'bg-transparent' : LEVEL_CLASS[level(dayTotal(days[d]))])}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between text-xs text-ink-4">
        <span>{total} activities in the last year</span>
        <span className="flex items-center gap-1">
          Less
          {LEVEL_CLASS.map((c) => (
            <span key={c} className={cx(CELL, c)} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}
