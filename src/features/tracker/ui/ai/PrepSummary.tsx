import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { IconButton } from '../../../../design-system/IconButton';
import { useAi, useAiTask } from '../../../ai/useAi';
import { setPrep } from '../../model/aiEdits';
import { cachedPrep } from '../../model/prepCache';
import { ROUND_KIND } from '../../model/rounds';
import type { Application, Prep } from '../../model/types';
import { apply, useTracker } from '../../store/useTracker';
import { ClampText } from '../detail/ClampText';
import { shortDate } from '../options';
import { AiStatus } from './AiStatus';
import { Sources } from './Sources';

/** F5: how this company interviews, in short, with its tips folded away. The round-by-round detail is in the steps below it. */
export function PrepSummary({ app }: { app: Application }) {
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
    <section className="flex flex-col gap-3 rounded-m bg-fill/60 p-4">
      <header className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">How {app.company} interviews</h3>
        <div className="flex items-center gap-1">
          {on && (
            <Button small disabled={busy} onClick={build}>
              <Icon name="book" size={13} />
              {p ? 'Rebuild prep' : 'Build prep'}
            </Button>
          )}
          {p && <IconButton icon="trash" label="Remove the prep" small onClick={() => apply(setPrep(app.id, undefined))} />}
        </div>
      </header>
      <AiStatus busy={busy} error={error} working={config?.web ? 'Looking up their process and reported questions… this can take a minute.' : 'Thinking…'} />
      {!p && !busy && !cached && <p className="text-sm text-ink-3">Got the call? Build prep to see their rounds, the questions people reported for each, and the notes to revise.</p>}
      {cached && !busy && (
        <div className="flex flex-wrap items-center gap-3 text-sm text-ink-2">
          <span>
            You already have {app.company}'s prep from {cached.from.role || 'another application'} ({shortDate(cached.prep.on)}).
          </span>
          <Button small variant="primary" onClick={() => apply(setPrep(app.id, cached.prep))}>
            Use it
          </Button>
        </div>
      )}
      {p?.process && <ClampText text={p.process} className="text-sm leading-relaxed text-ink-2" />}
      {p && p.tips.length > 0 && (
        <details className="group text-sm">
          <summary className="flex cursor-pointer list-none items-center gap-1 font-medium text-ink-2">
            <Icon name="chevronRight" size={13} className="transition-transform group-open:rotate-90" />
            {p.tips.length} tips
          </summary>
          <ul className="mt-2 flex flex-col gap-1.5 pl-5 text-ink-2">
            {p.tips.map((t, i) => (
              <li key={i} className="list-disc">
                {t}
              </li>
            ))}
          </ul>
        </details>
      )}
      {p && <Sources sources={p.sources} by={p.by} on={p.on} />}
    </section>
  );
}
