import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { IconButton } from '../../../../design-system/IconButton';
import { useAi, useAiTask } from '../../../ai/useAi';
import { factsFromResearch, fillable, setResearch } from '../../model/aiEdits';
import { saveApplication } from '../../model/edits';
import type { Application, Research, Target } from '../../model/types';
import { apply } from '../../store/useTracker';
import { Panel } from '../detail/Panel';
import { AiStatus } from './AiStatus';
import { Sources } from './Sources';

type Props = { app: Application; target?: Target };

function Row({ label, children }: { label: string; children: string }) {
  if (!children) return null;
  return (
    <div className="grid gap-1 text-sm sm:grid-cols-[7rem_1fr]">
      <dt className="text-ink-4">{label}</dt>
      <dd className="whitespace-pre-wrap text-ink-2">{children}</dd>
    </div>
  );
}

/** F4: culture, pay, size and news for the company, then how it fits your target. Facts are copied only when you say so. */
export function ResearchPanel({ app, target: t }: Props) {
  const { on, config } = useAi();
  const { run, busy, error } = useAiTask<Research>();
  const r = app.research;
  if (!on && !r) return <p className="text-sm text-ink-3">Turn on AI in Settings to research {app.company}: culture, pay for this role, size and recent news.</p>;

  const research = async () => {
    const input = { company: app.company, role: app.role, location: app.facts.location, jd: app.jdText, targetTitle: t?.title, salaryMin: t?.salaryMin ? String(t.salaryMin) : '', currency: t?.currency ?? 'INR', locations: t?.locations, workModes: t?.workModes, stack: t?.stack, mustHaves: t?.mustHaves, dealBreakers: t?.dealBreakers };
    const result = await run('research', input);
    if (result) apply(setResearch(app.id, result));
  };
  const fill = r ? fillable(app, r) : 0;

  return (
    <Panel
      title="Company research"
      aside={
        <div className="flex items-center gap-1">
          {on && (
            <Button small disabled={busy} onClick={research}>
              <Icon name="search" size={13} />
              {r ? 'Again' : 'Research'}
            </Button>
          )}
          {r && <IconButton icon="trash" label="Remove the research" small onClick={() => apply(setResearch(app.id, undefined))} />}
        </div>
      }
    >
      <AiStatus busy={busy} error={error} working={config?.web ? 'Searching the web… this can take a minute.' : 'Thinking…'} />
      {!r && !busy && <p className="text-sm text-ink-3">Look up culture, pay for this role, size and recent news{config?.web ? ', with sources' : ''}. Then see how it fits {t ? `“${t.title}”` : 'your target'}.</p>}
      {r && (
        <>
          {r.summary && <p className="text-sm text-ink-2">{r.summary}</p>}
          {r.fitNote && <p className="rounded-m bg-accent-soft px-4 py-3 text-sm text-ink">{r.fitNote}</p>}
          <dl className="flex flex-col gap-3">
            <Row label="Culture">{r.culture}</Row>
            <Row label="Pay">{r.salary}</Row>
            <Row label="Locations">{r.locations.join(' · ')}</Row>
            <Row label="Size">{r.size}</Row>
            <Row label="News">{r.news.map((n) => `• ${n}`).join('\n')}</Row>
          </dl>
          {fill > 0 && (
            <Button small variant="ghost" className="self-start" onClick={() => apply(saveApplication({ ...app, facts: factsFromResearch(app, r) }))}>
              Fill {fill} empty fact{fill === 1 ? '' : 's'} from this, to update the fit
            </Button>
          )}
          <Sources sources={r.sources} by={r.by} on={r.on} />
        </>
      )}
    </Panel>
  );
}
