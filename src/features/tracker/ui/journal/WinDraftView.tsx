import { Badge } from '../../../../design-system/Badge';
import type { WinDraft } from '../../model/journalChat';
import { checkBullet, isAchievement, LANES, WIN_KIND } from '../../model/lanes';

function Line({ label, text }: { label: string; text?: string }) {
  return (
    <div className="flex gap-3 text-sm">
      <span className="w-24 shrink-0 text-xs text-ink-4">{label}</span>
      <span className={text ? 'text-ink-2' : 'text-ink-4'}>{text || 'Not said yet'}</span>
    </div>
  );
}

/** The entry as it will be saved: what, the X/Y/Z of it, and the bullet with any rule it breaks. */
export function WinDraftView({ draft: d }: { draft: WinDraft }) {
  const problems = checkBullet(d.bullet);
  return (
    <div className="flex flex-col gap-2 rounded-m bg-fill px-4 py-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone={isAchievement(d.kind) ? 'note' : 'neutral'}>{WIN_KIND[d.kind]}</Badge>
        {d.year && <Badge tone="faint">{String(d.year)}</Badge>}
        {d.lanes.map((l) => (
          <Badge key={l} tone="info">
            {LANES[l]}
          </Badge>
        ))}
      </div>
      <Line label="What" text={d.title} />
      {isAchievement(d.kind) ? (
        <Line label="For" text={d.result} />
      ) : (
        <>
          <Line label="Outcome (X)" text={d.result} />
          <Line label="Number (Y)" text={d.metric} />
          <Line label="How (Z)" text={d.action} />
        </>
      )}
      {d.bullet && (
        <div className="flex flex-col gap-1 border-t border-line pt-2">
          <p className="text-sm font-medium text-ink">{d.bullet}</p>
          {problems.map((p) => (
            <p key={p} className="text-xs text-viz-2">
              {p}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
