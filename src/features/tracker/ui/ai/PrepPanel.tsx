import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { IconButton } from '../../../../design-system/IconButton';
import { useAi, useAiTask } from '../../../ai/useAi';
import { setPrep } from '../../model/aiEdits';
import { cachedPrep } from '../../model/prepCache';
import { ROUND_KIND } from '../../model/rounds';
import type { Application, Prep } from '../../model/types';
import { apply, useTracker } from '../../store/useTracker';
import { shortDate } from '../options';
import { Panel } from '../detail/Panel';
import { AiStatus } from './AiStatus';
import { PrepRounds } from './PrepRounds';
import { Sources } from './Sources';

/** F5: when you get the call, how this company interviews, round by round, with reported questions. */
export function PrepPanel({ app }: { app: Application }) {
  const { on, config } = useAi();
  const { run, busy, error } = useAiTask<Prep>();
  const { data } = useTracker();
  const p = app.prep;
  const cached = p ? undefined : cachedPrep(data, app);
  if (!on && !p && !cached) return null;

  const build = async () => {
    const result = await run('prep', { company: app.company, role: app.role, logged: app.rounds.map((r) => ROUND_KIND[r.kind]) });
    if (result) apply(setPrep(app.id, result));
  };

  return (
    <Panel
      title="Interview prep"
      aside={
        <div className="flex items-center gap-1">
          {on && (
            <Button small disabled={busy} onClick={build}>
              <Icon name="book" size={13} />
              {p ? 'Again' : 'Build prep'}
            </Button>
          )}
          {p && <IconButton icon="trash" label="Remove the prep" small onClick={() => apply(setPrep(app.id, undefined))} />}
        </div>
      }
    >
      <AiStatus busy={busy} error={error} working={config?.web ? 'Looking up their process and reported questions… this can take a minute.' : 'Thinking…'} />
      {!p && !busy && <p className="text-sm text-ink-3">Got the call? See how {app.company} runs its rounds, the questions people reported for each, and the notes to revise.</p>}
      {cached && !busy && (
        <div className="flex flex-wrap items-center gap-3 rounded-m bg-fill px-4 py-3 text-sm text-ink-2">
          <span>
            You already have {app.company}'s prep from {cached.from.role || 'another application'} ({shortDate(cached.prep.on)}).
          </span>
          <Button small variant="primary" onClick={() => apply(setPrep(app.id, cached.prep))}>
            Use it
          </Button>
        </div>
      )}
      {p && (
        <>
          {p.process && <p className="text-sm text-ink-2">{p.process}</p>}
          {p.rounds.length > 0 && <PrepRounds rounds={p.rounds} done={app.rounds.length} />}
          {p.tips.length > 0 && (
            <ul className="flex flex-col gap-1 text-sm text-ink-2">
              {p.tips.map((t, i) => (
                <li key={i}>• {t}</li>
              ))}
            </ul>
          )}
          <Sources sources={p.sources} by={p.by} on={p.on} />
        </>
      )}
    </Panel>
  );
}
