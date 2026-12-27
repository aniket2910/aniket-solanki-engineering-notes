import { Badge, type BadgeTone } from '../../../design-system/Badge';
import { Button } from '../../../design-system/Button';
import { Icon } from '../../../design-system/Icon';
import { changeText } from '../model/daily';
import { DailySetting } from './DailySetting';
import type { Daily, Lane, RunNote, ScoutRun } from '../model/types';

type Props = { run: ScoutRun | null; running: boolean; error: string; last?: RunNote; web: boolean; daily: Daily | null; onStart: () => void; onStop: () => void };

const TONE: Record<Lane['state'], BadgeTone> = { waiting: 'faint', searching: 'info', done: 'accent', failed: 'danger', stopped: 'faint' };

const laneText = (l: Lane) => {
  if (l.note && l.state !== 'failed') return l.note;
  if (l.state === 'done') return `${l.found} found${l.closed ? `, ${l.closed} closed` : ''}`;
  return { waiting: 'waiting', searching: 'searching…', failed: 'failed', stopped: 'stopped' }[l.state];
};

const when = (iso: string) => {
  const d = new Date(iso);
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? `today at ${time}` : `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} at ${time}`;
};

/** The one button: start today's search, watch each part finish, or stop it. */
export function RunPanel({ run, running, error, last, web, daily, onStart, onStop }: Props) {
  const failed = !running && run ? run.lanes.filter((l) => l.state === 'failed') : [];
  return (
    <section aria-label="Run Job Scout" className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-6 shadow-s">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold text-ink">
            {running ? 'Searching the market' : 'Find jobs for me'}
            {web && (
              <Badge dot tone="accent">
                Web search through AI is on
              </Badge>
            )}
          </h2>
          <p className="text-sm text-ink-3">
            {running
              ? `${web ? 'This takes several minutes.' : 'This takes about a minute.'} You can leave this page; jobs appear below as they arrive.`
              : last
                ? `Last run ${when(last.at)}: ${changeText(last)}.`
                : web
                  ? 'Reads your company boards and job sites, searches the web through Claude, then looks up pay and ratings.'
                  : 'Reads the job boards of the companies on your list, and searches job sites by your skills. No AI needed.'}
          </p>
        </div>
        {running ? (
          <Button onClick={onStop}>Stop</Button>
        ) : (
          <Button variant="primary" onClick={onStart}>
            <Icon name="search" size={15} />
            Run Job Scout
          </Button>
        )}
      </div>
      {running && run && (
        <ul role="status" className="flex flex-wrap gap-2">
          {run.lanes.map((l) => (
            <li key={l.name}>
              <Badge dot tone={TONE[l.state]}>
                {l.name}: {laneText(l)}
              </Badge>
            </li>
          ))}
        </ul>
      )}
      {(error || failed.length > 0) && (
        <p role="alert" className="text-sm text-danger">
          {error || `${failed.map((l) => l.name).join(', ')} could not be searched: ${failed[0].error}`}
        </p>
      )}
      <DailySetting daily={daily} web={web} />
    </section>
  );
}
