import { Link } from 'react-router-dom';
import { Icon } from '../../../design-system/Icon';
import { Meter } from '../../../design-system/Meter';
import { streaks } from '../../dsa/progress/dates';
import { useProgress } from '../../dsa/progress/store';
import { hours } from '../model/clock';
import { pace } from '../model/pace';
import { TRACK_LABEL, trackMinutes, trackOrder } from '../model/shares';
import { doneItems } from '../model/state';
import type { DayPlan, PlanSettings } from '../model/types';
import { planPath } from '../paths';
import type { Planner } from '../usePlanner';
import { dayName } from './dayName';
import { TestCard } from './test/TestCard';
import { InterviewPanel } from './InterviewPanel';
import { PaceNote } from './PaceNote';
import { Timetable } from './Timetable';
import { TrackCard } from './TrackCard';

const minutesNow = (d = new Date()) => d.getHours() * 60 + d.getMinutes();
const daysTo = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
const LINK = 'rounded-full px-3 py-1.5 text-sm font-medium no-underline hover:bg-fill';

/** Today's plan: what to do, how much is left, and one button to begin. */
export function Today({ p, settings, day }: { p: Planner; settings: PlanSettings; day: DayPlan }) {
  const { current } = streaks(useProgress().days);
  const done = doneItems(day, p.progress);
  const minutes = trackMinutes(settings.study, p.groups, p.focus?.kind);
  const order = trackOrder(minutes, p.focus?.kind);
  const next = order.find((t) => day.items.some((i) => i.track === t && !done.includes(i) && p.byId.has(i.id)));
  const total = day.items.reduce((n, i) => n + i.minutes, 0);
  const spent = done.reduce((n, i) => n + i.minutes, 0);
  const n = daysTo(settings.start, p.today) + 1;
  const wait = p.focus && daysTo(p.today, p.focus.on);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-12 sm:py-16">
      <header className="flex flex-col gap-5">
        <span className="text-xs font-semibold tracking-widest text-accent uppercase">{n > settings.days ? 'Plan · extra time' : `Plan · day ${n} of ${settings.days}`}</span>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-4xl font-semibold text-ink sm:text-5xl">{dayName(p.today)}</h1>
          {next && (
            <Link to={planPath.session(next)} className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-surface no-underline hover:opacity-90">
              <Icon name="play" size={14} />
              {done.length ? 'Continue' : 'Start'} with {TRACK_LABEL[next]}
            </Link>
          )}
        </div>
        <Meter value={spent} max={total} label="Today's plan done" />
        <p className="text-sm text-ink-3">
          {next ? `${done.length} of ${day.items.length} done · ${hours(total - spent)} left · ${current} day streak. Whatever you leave goes back into the coming days.` : `Today's plan is done. ${current} day streak.`}
        </p>
        {p.focus && (
          <p className="flex items-start gap-2 rounded-m bg-note px-4 py-3 text-sm text-note-ink">
            <Icon name="target" size={16} className="mt-0.5 shrink-0" />
            <span>
              Interview mode: <strong>{day.focus}</strong> {wait ? `in ${wait} day${wait === 1 ? '' : 's'}` : 'is today'}. Questions for this round come first, and your other topics still get a look.
            </span>
          </p>
        )}
        <nav aria-label="Plan pages" className="-ml-3 flex flex-wrap gap-1">
          <Link to={planPath.levels} className={LINK}>Level check</Link>
          <Link to={planPath.tests} className={LINK}>Tests</Link>
          <Link to={planPath.setup} className={LINK}>Change the plan</Link>
        </nav>
      </header>
      <TestCard p={p} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid items-start gap-4 md:grid-cols-2">
          {order.map((t) => (
            <TrackCard key={t} track={t} items={day.items.filter((i) => i.track === t)} byId={p.byId} progress={p.progress} on={p.today} />
          ))}
        </div>
        <aside className="flex flex-col gap-4">
          <section className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-5">
            <h2 className="text-sm font-semibold text-ink-3">The whole plan</h2>
            <PlanProgress p={p} settings={settings} />
          </section>
          <InterviewPanel ahead={p.ahead} applications={p.applications} today={p.today} />
          <Timetable settings={settings} minutes={minutes} order={order} now={minutesNow()} />
        </aside>
      </div>
    </div>
  );
}

function PlanProgress({ p, settings }: { p: Planner; settings: PlanSettings }) {
  const pc = pace(p.groups, p.progress, settings, p.today);
  return (
    <>
      <p className="text-sm text-ink">
        {pc.covered} of {pc.total} covered at least once
      </p>
      <Meter size="sm" value={pc.covered} max={pc.total} label="Whole plan covered" />
      <PaceNote pace={pc} />
    </>
  );
}
