import { Link } from 'react-router-dom';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { useAi, useAiTask } from '../../../ai/useAi';
import { TOPIC } from '../../model/rounds';
import type { Application, TrackerData } from '../../model/types';
import { readInput, saveRead, weekOf, type WeeklyRead } from '../../model/weeklyRead';
import { apply } from '../../store/useTracker';
import { AiStatus } from '../ai/AiStatus';
import { Panel } from '../detail/Panel';
import { shortDate } from '../options';
import { readPath } from '../topicLink';

/** I24: this week's written read of the year, or the latest one, with a way to write it again. */
export function WeeklyReadPanel({ data, apps, year }: { data: TrackerData; apps: Application[]; year: number }) {
  const { on } = useAi();
  const { run, busy, error } = useAiTask<WeeklyRead>();
  const week = weekOf();
  const read = data.reads.find((r) => r.year === year);
  const fresh = read?.week === week;
  if (!on && !read) return null;

  const write = async () => {
    const result = await run('weekly-read', { week, year: String(year), stats: readInput(apps, week) });
    if (result) apply(saveRead(result));
  };

  return (
    <Panel
      title={read ? `${fresh ? 'This week' : `Week of ${shortDate(read.week)}`}: the read` : 'The weekly read'}
      aside={
        on && (
          <Button small variant={fresh ? 'secondary' : 'primary'} disabled={busy} onClick={write}>
            <Icon name="spark" size={13} />
            {fresh ? 'Write again' : "Write this week's read"}
          </Button>
        )
      }
    >
      <AiStatus busy={busy} error={error} working="Reading your year…" />
      {!read && !busy && <p className="text-sm text-ink-3">A short written read of where you stand, what keeps coming up in interviews, and what to revise next week.</p>}
      {read && (
        <div className="flex flex-col gap-3">
          <p className="text-base font-medium text-ink">{read.headline}</p>
          {read.standing && <p className="text-sm text-ink-2">{read.standing}</p>}
          {read.patterns.length > 0 && (
            <ul className="flex flex-col gap-1 text-sm text-ink-2">
              {read.patterns.map((p) => (
                <li key={p}>• {p}</li>
              ))}
            </ul>
          )}
          {read.next.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className="text-xs font-medium text-ink-4">Next week</p>
              <ol className="flex flex-col gap-1 text-sm text-ink-2">
                {read.next.map((n, i) => {
                  const to = readPath(n.topic);
                  return (
                    <li key={n.what}>
                      {i + 1}. {n.what} {to ? <Link to={to}>({TOPIC[n.topic]} notes)</Link> : <span className="text-ink-4">({TOPIC[n.topic]})</span>}
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
          <p className="text-xs text-ink-4">
            Written by {read.by} · {shortDate(read.on)}
          </p>
        </div>
      )}
    </Panel>
  );
}
