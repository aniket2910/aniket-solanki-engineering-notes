import { Link } from 'react-router-dom';
import { Icon } from '../../../design-system/Icon';
import { cx } from '../../../shared/lib/cx';
import { activeLog, type Days } from '../../activity/model/merge';
import { YearGrid } from '../../activity/ui/YearGrid';
import { addDays, streaks } from '../../dsa/progress/dates';

const letter = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'narrow' });
const name = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long' });

type Props = { days: Days; today: string; picked?: string; onPick: (day: string) => void };

/** Your streak across every place you work, the last seven days, and the year. Today is open until midnight. */
export function Streak({ days, today, picked, onPick }: Props) {
  const { current, longest } = streaks(activeLog(days));
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return (
    <section className="flex flex-col gap-6 rounded-lg border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <h2 className="text-lg font-semibold text-ink">{current} day streak</h2>
          <p className="text-sm text-ink-3">Best {longest}. {days[today] ? 'Today is done.' : <Link to="/plan">{current ? 'Do one thing today to keep it' : 'Start one today'}</Link>}</p>
        </div>
        <ol className="flex gap-2">
          {week.map((d) => (
            <li key={d} aria-label={`${name(d)}: ${days[d] ? 'active' : 'quiet'}`} className="flex flex-col items-center gap-1 text-xs text-ink-4">
              <span className={cx('grid size-8 place-items-center rounded-full', days[d] ? 'bg-accent text-surface' : d === today ? 'border-2 border-accent' : 'bg-fill')}>{days[d] && <Icon name="check" size={14} strokeWidth={2.4} />}</span>
              <span aria-hidden>{letter(d)}</span>
            </li>
          ))}
        </ol>
      </div>
      <YearGrid days={days} picked={picked} onPick={onPick} />
    </section>
  );
}
