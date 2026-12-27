import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Icon } from '../../design-system/Icon';
import { Meter } from '../../design-system/Meter';
import { rate } from '../../features/dsa/progress/actions';
import { TRACK_LABEL, TRACKS } from '../../features/plan/model/shares';
import { isDone } from '../../features/plan/model/state';
import type { Track } from '../../features/plan/model/types';
import { planPath } from '../../features/plan/paths';
import { PlanGate } from '../../features/plan/ui/PlanGate';
import { SessionItem } from '../../features/plan/ui/SessionItem';
import type { Planner } from '../../features/plan/usePlanner';

function Session({ p, track }: { p: Planner; track: Track }) {
  // Items put off with "Later" go to the back of the line, in the order they were put off.
  const [later, setLater] = useState<string[]>([]);
  const items = p.day?.items.filter((i) => p.byId.has(i.id)) ?? [];
  const mine = items.filter((i) => i.track === track);
  const open = mine.filter((i) => !isDone(i.id, p.today, p.progress)).sort((a, b) => later.indexOf(a.id) - later.indexOf(b.id));
  const now = open[0];
  const nextTrack = TRACKS.find((t) => t !== track && items.some((i) => i.track === t && !isDone(i.id, p.today, p.progress)));

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-10">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3 text-sm">
          <Link to={planPath.home} className="inline-flex items-center gap-1 no-underline">
            <Icon name="chevronLeft" size={14} />
            Today
          </Link>
          <span className="text-ink-3">
            {TRACK_LABEL[track]} · {mine.length - open.length} of {mine.length}
          </span>
        </div>
        <Meter size="sm" value={mine.length - open.length} max={mine.length} label="Session done" />
      </div>
      {now ? (
        <SessionItem
          key={now.id}
          item={p.byId.get(now.id)!}
          minutes={now.minutes}
          onRate={(r) => rate(now.id, r)}
          onLater={open.length > 1 ? () => setLater((l) => [...l.filter((x) => x !== now.id), now.id]) : undefined}
        />
      ) : (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <h1 className="text-3xl font-semibold text-ink">{TRACK_LABEL[track]} is done for today.</h1>
          <Link to={nextTrack ? planPath.session(nextTrack) : planPath.home} className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-surface no-underline hover:opacity-90">
            {nextTrack ? `Next: ${TRACK_LABEL[nextTrack]}` : 'Back to today'}
          </Link>
        </div>
      )}
    </div>
  );
}

/** One session of today's plan, one item at a time. */
export default function SessionPage() {
  const track = useParams().track as Track;
  if (!TRACKS.includes(track)) return <Navigate to={planPath.home} replace />;
  return (
    <PlanGate>
      {(p) => {
        if (!p.settings || !p.started) return <Navigate to={planPath.home} replace />;
        return p.day ? <Session key={track} p={p} track={track} /> : null;
      }}
    </PlanGate>
  );
}
