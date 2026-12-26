import { Badge } from '../../../../design-system/Badge';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { LANES } from '../../model/lanes';
import { bulletOf } from '../../model/resume';
import type { Tailor } from '../../model/tailor';
import type { Accomplishment } from '../../model/types';

type Props = { t: Tailor; accs: Accomplishment[]; approved: boolean; onApprove: () => void; onDiscard: () => void };

/** The tailored choice to check: what the posting requires, the bullets in order and why, and the gaps. */
export function TailorResult({ t, accs, approved, onApprove, onDiscard }: Props) {
  const title = (id: string) => accs.find((a) => a.id === id);
  return (
    <div className="flex flex-col gap-3 rounded-m bg-fill px-4 py-3 text-sm">
      <p className="flex flex-wrap items-center gap-2 font-medium text-ink">
        {[t.role, t.company].filter(Boolean).join(' at ') || 'The posting'}
        <Badge tone="info">{LANES[t.lane]}</Badge>
      </p>
      {t.mustHaves.length > 0 && (
        <ul className="flex flex-col gap-1">
          {t.mustHaves.map((m) => (
            <li key={m.text} className="flex items-start gap-2 text-ink-2">
              <Icon name={m.covered ? 'check' : 'close'} size={13} className={m.covered ? 'mt-1 text-accent' : 'mt-1 text-danger'} />
              {m.text}
            </li>
          ))}
        </ul>
      )}
      <ol className="flex flex-col gap-2">
        {t.picks.map((p, i) => {
          const a = title(p.id);
          return a ? (
            <li key={p.id} className="flex gap-2">
              <span className="text-xs text-ink-4 tabular-nums">{i + 1}</span>
              <span className="flex flex-col">
                <span className="text-ink">{bulletOf(a)}</span>
                {p.why && <span className="text-xs text-ink-4">{p.why}</span>}
              </span>
            </li>
          ) : null;
        })}
      </ol>
      {t.gaps.length > 0 && (
        <p className="text-xs text-ink-3">
          <span className="font-medium text-ink-2">Not on your resume, so be ready to talk about it: </span>
          {t.gaps.join('; ')}
        </p>
      )}
      {t.summary && <p className="text-ink-3 italic">{t.summary}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {approved ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-accent">
            <Icon name="check" size={13} />
            In use. Open it in the editor to finish it.
          </span>
        ) : (
          <Button small variant="primary" onClick={onApprove} disabled={!t.picks.length}>
            Use these {t.picks.length} bullets
          </Button>
        )}
        <Button small variant="ghost" onClick={onDiscard}>
          Discard
        </Button>
      </div>
    </div>
  );
}
