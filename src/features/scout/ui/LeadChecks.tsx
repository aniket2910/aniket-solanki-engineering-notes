import { Icon, type IconName } from '../../../design-system/Icon';
import type { CheckResult } from '../../tracker/model/fit';
import type { Assessed } from '../model/assess';

const LOOK: Record<CheckResult, { icon: IconName; tone: string; said: string }> = {
  pass: { icon: 'check', tone: 'text-accent', said: 'Yes' },
  fail: { icon: 'close', tone: 'text-danger', said: 'No' },
  unknown: { icon: 'search', tone: 'text-ink-4', said: 'Not known' },
};

/** The reasons behind the fit, plus what employees say. */
export function LeadChecks({ row: { lead: l, checks } }: { row: Assessed }) {
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-4 text-sm">
      <ul className="flex flex-col gap-1.5">
        {checks.map((c) => (
          <li key={c.label} className="flex items-start gap-2">
            <span className={`mt-0.5 shrink-0 ${LOOK[c.result].tone}`}>
              <Icon name={LOOK[c.result].icon} size={14} strokeWidth={2.2} />
              <span className="sr-only">{LOOK[c.result].said}</span>
            </span>
            <span className="text-ink-2">
              {c.label} <span className="text-ink-4">{c.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      {l.culture && (
        <p className="text-ink-2">
          <span className="text-ink-4">Culture: </span>
          {l.culture}
        </p>
      )}
      {l.stabilityNote && (
        <p className="text-ink-2">
          <span className="text-ink-4">Stability: </span>
          {l.stabilityNote}
        </p>
      )}
    </div>
  );
}
