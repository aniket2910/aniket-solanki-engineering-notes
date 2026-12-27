import { Badge } from '../../../design-system/Badge';
import { Button } from '../../../design-system/Button';
import { IconButton } from '../../../design-system/IconButton';
import { countText } from '../../activity/model/merge';
import { SITE } from '../../activity/model/sites';
import type { Site } from '../../activity/model/types';
import { addDays } from '../../dsa/progress/dates';
import { dayOf } from '../model/line';
import type { Journey } from '../useJourney';
import { Change } from './Change';
import { longDay } from './when';

type Props = { j: Journey; day: string; onDay: (day: string) => void; onEdit: (entryId: string) => void };

/** One day: what moved the line, the problems solved and the changes made, each with its link. */
export function DayPanel({ j: { values, points, days, activity, today }, day, onDay, onEdit }: Props) {
  const value = values[dayOf(day) - values[0].day];
  const steps = points.filter((p) => p.on === day && p.kind !== 'study');
  const items = activity.items.filter((i) => i.on === day);
  const counts = Object.entries(days[day]?.counts ?? {}) as [Site | 'app', number][];
  return (
    <section aria-label="The day" className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">{day === today ? 'Today' : longDay(day)}</h2>
          <p className="text-sm text-ink-3">{value && <>{value.value} · <Change by={value.change} /></>}{counts.length > 0 && ` · ${counts.map(([p, n]) => countText(p, n)).join(', ')}`}</p>
        </div>
        <div className="flex shrink-0">
          <IconButton icon="chevronLeft" label="Day before" disabled={dayOf(day) <= values[0].day} onClick={() => onDay(addDays(day, -1))} />
          <IconButton icon="chevronRight" label="Day after" disabled={day >= today} onClick={() => onDay(addDays(day, 1))} />
        </div>
      </div>
      {steps.map((s) => (
        <div key={s.id} className="flex items-center justify-between gap-3 rounded-m bg-accent-soft px-4 py-3">
          <div className="min-w-0">
            <p className="font-medium text-ink">{s.title}</p>
            <p className="text-sm text-ink-3">{[s.points > 0 && `+${s.points}`, s.detail, !s.exact && 'only the year is known'].filter(Boolean).join(' · ')}</p>
          </div>
          {s.entryId && <Button small onClick={() => onEdit(s.entryId!)}>{s.exact ? 'Edit' : 'Set the month'}</Button>}
        </div>
      ))}
      {items.length > 0 && (
        <ul className="flex max-h-80 flex-col divide-y divide-line overflow-y-auto">
          {items.map((i) => (
            <li key={i.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
              <div className="min-w-0">
                <a href={i.url} target="_blank" rel="noreferrer" className="font-medium text-ink no-underline hover:underline">{i.title}</a>
                <p className="truncate text-xs text-ink-4">{[SITE[i.site].label, i.where?.split('/').at(-1), i.tags?.slice(0, 4).join(', ')].filter(Boolean).join(' · ')}</p>
              </div>
              {i.level && <Badge>{i.level}</Badge>}
            </li>
          ))}
        </ul>
      )}
      {!items.length && !steps.length && <p className="text-sm text-ink-3">{counts.some(([p]) => p !== 'app') ? 'The site shares how much you did that day, but not the names.' : counts.length ? 'Done here, in your plan and notes.' : day === today ? 'Nothing yet today. Solve one problem and the line moves.' : 'Nothing was logged on this day.'}</p>}
    </section>
  );
}
