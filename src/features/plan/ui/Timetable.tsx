import { cx } from '../../../shared/lib/cx';
import { clockTime, hours, timetable, type Slot } from '../model/clock';
import { TRACK_LABEL, TRACKS } from '../model/shares';
import type { PlanSettings, Track } from '../model/types';

const LABEL: Record<Slot['kind'], string> = { ...TRACK_LABEL, morning: 'Bath and breakfast', lunch: 'Lunch', dinner: 'Dinner', break: 'Break', jobs: 'Job applications', free: 'Free time', spare: 'Spare time' };
const isStudy = (k: Slot['kind']) => (TRACKS as string[]).includes(k);

type Props = { settings: PlanSettings; minutes: Record<Track, number>; order?: Track[]; /** Minutes since midnight, to mark the current slot. */ now?: number };

/** The day by the clock. */
export function Timetable({ settings, minutes, order, now }: Props) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-5">
      <h2 className="text-sm font-semibold text-ink-3">Your day by the clock</h2>
      <ol className="flex flex-col">
        {timetable(settings, minutes, order).map((s) => {
          const live = now !== undefined && now >= s.from && now < s.to;
          return (
            <li key={s.from} aria-current={live ? 'time' : undefined} className={cx('grid grid-cols-[4.5rem_1fr_auto] items-baseline gap-2 rounded-sm px-2 text-sm', s.kind === 'break' ? 'py-0.5 text-xs' : 'py-1.5', live && 'bg-accent-soft')}>
              <span className="text-xs text-ink-4 tabular-nums">{clockTime(s.from)}</span>
              <span className={isStudy(s.kind) ? 'font-medium text-ink' : 'text-ink-3'}>{LABEL[s.kind]}</span>
              <span className="text-xs text-ink-4 tabular-nums">{hours(s.to - s.from)}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
