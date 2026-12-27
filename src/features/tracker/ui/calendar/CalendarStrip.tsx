import { Link } from 'react-router-dom';
import { cx } from '../../../../shared/lib/cx';
import { addDaysIso, isoToday } from '../../model/empty';
import { monthDays, upcoming } from '../../model/upcoming';
import type { Application } from '../../model/types';
import { trackPath } from '../../paths';
import { shortDate } from '../options';

const WEEKDAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** This month at a glance: a dot on every day with a round or a dated next step, and the next few listed. Hidden when nothing is coming. */
export function CalendarStrip({ apps }: { apps: Application[] }) {
  const today = isoToday();
  const items = upcoming(apps, today, addDaysIso(today, 30));
  if (!items.length) return null;
  const busy = new Map<string, 'round' | 'next'>();
  items.forEach((i) => busy.set(i.on, busy.get(i.on) === 'round' ? 'round' : i.kind));
  const month = new Date(`${today}T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  return (
    <section aria-label="Coming up" className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-s">
      <header className="flex items-baseline justify-between">
        <h2 className="text-xs font-semibold tracking-widest text-ink-4 uppercase">Coming up</h2>
        <span className="text-xs text-ink-4">{month}</span>
      </header>
      <ol className="flex gap-1 overflow-x-auto pb-1">
        {monthDays(today).map((d) => (
          <li
            key={d}
            title={busy.has(d) ? items.filter((i) => i.on === d).map((i) => `${i.app.company}: ${i.label}`).join('\n') : undefined}
            className={cx('flex w-8 shrink-0 flex-col items-center gap-1 rounded-sm py-1.5 text-xs', d === today ? 'bg-accent-soft text-accent' : d < today ? 'text-ink-4' : 'text-ink-2')}
          >
            <span className="text-[10px] opacity-70">{WEEKDAY[new Date(`${d}T00:00:00`).getDay()]}</span>
            <span className="tabular-nums">{Number(d.slice(8))}</span>
            <span className={cx('size-1.5 rounded-full', busy.get(d) === 'round' ? 'bg-viz-2' : busy.get(d) === 'next' ? 'bg-ink-4' : 'bg-transparent')} />
          </li>
        ))}
      </ol>
      <ul className="flex flex-col divide-y divide-line">
        {items.slice(0, 5).map((i) => (
          <li key={`${i.app.id}-${i.kind}-${i.on}-${i.label}`}>
            <Link to={trackPath.app(i.app.id)} className="grid grid-cols-[4.5rem_1fr] items-baseline gap-3 py-2 text-sm no-underline hover:bg-fill">
              <span className="text-xs text-ink-4 tabular-nums">
                {i.on === today ? 'Today' : shortDate(i.on)}
                {i.time && ` ${i.time}`}
              </span>
              <span className="min-w-0 truncate">
                <span className="font-medium text-ink">{i.app.company}</span>
                <span className={cx('ml-2', i.kind === 'round' ? 'text-viz-2' : 'text-ink-3')}>{i.label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
