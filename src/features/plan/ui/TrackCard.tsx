import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, type BadgeTone } from '../../../design-system/Badge';
import { Button } from '../../../design-system/Button';
import { Icon } from '../../../design-system/Icon';
import { Meter } from '../../../design-system/Meter';
import { cx } from '../../../shared/lib/cx';
import { hours } from '../model/clock';
import { TRACK_LABEL } from '../model/shares';
import { isDone } from '../model/state';
import type { PlanItem, PlannedItem, Progress, Reason, Track } from '../model/types';
import { planPath } from '../paths';

const REASON: Record<Reason, { label: string; tone: BadgeTone }> = {
  reported: { label: 'Reported', tone: 'strong' },
  likely: { label: 'Likely', tone: 'info' },
  missed: { label: 'You missed this', tone: 'danger' },
  yours: { label: 'Your answer', tone: 'accent' },
  due: { label: 'Due again', tone: 'note' },
  new: { label: 'New', tone: 'neutral' },
  weak: { label: 'Weak', tone: 'warn' },
  practice: { label: 'Practice', tone: 'accent' },
};
const SHOWN = 4;

type Props = { track: Track; items: PlannedItem[]; byId: Map<string, PlanItem>; progress: Progress; on: string };

/** One study session: how much is left, what is in it and why, and the button that starts it. */
export function TrackCard({ track, items, byId, progress, on }: Props) {
  const [all, setAll] = useState(false);
  const known = items.filter((i) => byId.has(i.id));
  const left = known.filter((i) => !isDone(i.id, on, progress));
  const done = known.length - left.length;
  const ordered = [...left, ...known.filter((i) => isDone(i.id, on, progress))];
  if (!known.length) return null;
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-s">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">{TRACK_LABEL[track]}</h2>
          <p className="text-sm text-ink-3">{left.length ? `${left.length} to do · ${hours(left.reduce((n, i) => n + i.minutes, 0))}` : `All ${done} done`}</p>
        </div>
        {left.length > 0 && (
          <Link to={planPath.session(track)} className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-4 py-1.5 text-sm font-medium text-ink no-underline hover:bg-fill">
            <Icon name="play" size={12} />
            {done ? 'Continue' : 'Start'}
          </Link>
        )}
      </div>
      <Meter size="sm" value={done} max={known.length} label={`${TRACK_LABEL[track]} done`} />
      <ul className="flex flex-col gap-2.5">
        {ordered.slice(0, all ? undefined : SHOWN).map((p) => {
          const item = byId.get(p.id)!;
          const finished = isDone(p.id, on, progress);
          return (
            <li key={p.id} className="flex items-start justify-between gap-3 text-sm">
              <span className="min-w-0">
                <Link to={item.to} className={cx('no-underline hover:underline', finished ? 'text-ink-4 line-through' : 'text-ink')}>
                  {item.title}
                </Link>
                <span className="block text-xs text-ink-4">{item.subtitle} · {p.minutes} min</span>
              </span>
              {finished ? <Icon name="check" size={15} className="mt-0.5 shrink-0 text-accent" /> : <Badge tone={REASON[p.reason].tone}>{REASON[p.reason].label}</Badge>}
            </li>
          );
        })}
      </ul>
      {ordered.length > SHOWN && (
        <Button small variant="ghost" className="self-start" onClick={() => setAll(!all)}>
          {all ? 'Show fewer' : `Show all ${ordered.length}`}
        </Button>
      )}
    </section>
  );
}
