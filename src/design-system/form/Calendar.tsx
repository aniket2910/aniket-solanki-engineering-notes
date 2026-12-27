import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { cx } from '../../shared/lib/cx';
import { IconButton } from '../IconButton';
import { dateOf, isoOf, monthDays, shiftDays, shiftMonths } from './calendarDays';

type Props = { value?: string; min?: string; mode: 'day' | 'month'; onPick: (iso: string) => void };

const CELL = 'grid h-9 cursor-pointer place-items-center rounded-m text-sm tabular-nums transition-colors duration-100 disabled:cursor-default disabled:opacity-30';
const cell = (on: boolean, now: boolean, faint = false) => cx(CELL, on ? 'bg-accent font-semibold text-surface' : cx('enabled:hover:bg-fill', now ? 'font-semibold text-accent' : faint ? 'text-ink-4' : 'text-ink'));

/** A month of days, or a year of months. The heading switches between them, which makes far dates quick. */
export function Calendar({ value, min, mode, onPick }: Props) {
  const today = isoOf(new Date());
  const [at, setAt] = useState(value || (min && min > today ? min : today));
  const [months, setMonths] = useState(mode === 'month');
  const grid = useRef<HTMLDivElement>(null);
  const day = at.length === 7 ? `${at}-01` : at;
  const turn = (n: number) => setAt(shiftMonths(day, months ? n * 12 : n));

  // Focus follows the arrow keys; turning a page with the buttons leaves focus on them.
  const byKey = useRef(true);
  useEffect(() => {
    if (byKey.current) grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
    byKey.current = false;
  }, [at, months]);

  const onKeyDown = (e: KeyboardEvent) => {
    const row = months ? 3 : 7;
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -row, ArrowDown: row }[e.key];
    const page = { PageUp: -1, PageDown: 1 }[e.key];
    if (!by && !page) return;
    e.preventDefault();
    byKey.current = true;
    if (page) turn(page);
    else setAt(months ? shiftMonths(day, by!) : shiftDays(day, by!));
  };
  const pickMonth = (iso: string) => {
    if (mode === 'month') return onPick(iso.slice(0, 7));
    byKey.current = true;
    setAt(iso);
    setMonths(false);
  };

  return (
    <div className="flex w-66 flex-col gap-2">
      <div className="flex items-center justify-between">
        <IconButton icon="chevronLeft" label={months ? 'Year before' : 'Month before'} onClick={() => turn(-1)} />
        <button type="button" disabled={mode === 'month'} onClick={() => setMonths(!months)} aria-live="polite" className="cursor-pointer rounded-full px-3 py-1 text-sm font-semibold text-ink enabled:hover:bg-fill disabled:cursor-default">
          {dateOf(day).toLocaleDateString('en-GB', months ? { year: 'numeric' } : { month: 'long', year: 'numeric' })}
        </button>
        <IconButton icon="chevronRight" label={months ? 'Year after' : 'Month after'} onClick={() => turn(1)} />
      </div>
      {months ? (
        <div ref={grid} onKeyDown={onKeyDown} className="grid grid-cols-3 gap-1">
          {Array.from({ length: 12 }, (_, i) => shiftMonths(day, i - dateOf(day).getMonth())).map((m) => (
            <button key={m} type="button" tabIndex={m === day ? 0 : -1} disabled={!!min && m.slice(0, 7) < min.slice(0, 7)} aria-pressed={m.slice(0, 7) === value?.slice(0, 7)} onClick={() => pickMonth(m)} className={cell(m.slice(0, 7) === value?.slice(0, 7), m.slice(0, 7) === today.slice(0, 7))}>
              {dateOf(m).toLocaleDateString('en-GB', { month: 'short' })}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div aria-hidden className="grid grid-cols-7 text-center text-xs text-ink-4">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
          <div ref={grid} onKeyDown={onKeyDown} className="grid grid-cols-7 gap-0.5">
            {monthDays(day).map((d) => (
              <button key={d} type="button" tabIndex={d === day ? 0 : -1} disabled={!!min && d < min} aria-pressed={d === value} aria-label={dateOf(d).toLocaleDateString('en-GB', { dateStyle: 'full' })} onClick={() => onPick(d)} className={cell(d === value, d === today, d.slice(0, 7) !== day.slice(0, 7))}>
                {Number(d.slice(8))}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
