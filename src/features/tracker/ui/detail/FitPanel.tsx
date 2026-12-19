import { Select } from '../../../../design-system/form/Field';
import { Icon, type IconName } from '../../../../design-system/Icon';
import { cx } from '../../../../shared/lib/cx';
import { setFitOverride } from '../../model/edits';
import { assessFit, FIT_LABEL, type CheckResult } from '../../model/fit';
import type { Application, Fit, Target } from '../../model/types';
import { apply } from '../../store/useTracker';
import { FitBadge } from '../Badges';
import { Panel } from './Panel';

const MARK: Record<CheckResult, { icon: IconName; className: string }> = {
  pass: { icon: 'check', className: 'bg-accent-soft text-accent' },
  fail: { icon: 'close', className: 'bg-danger/12 text-danger' },
  unknown: { icon: 'clock', className: 'bg-fill text-ink-4' },
};

/** The fit verdict and every check behind it. You can overrule it by hand. */
export function FitPanel({ app, target }: { app: Application; target?: Target }) {
  const { fit, computed, checks, overridden } = assessFit(target, app);
  const auto = computed ? `Worked out: ${FIT_LABEL[computed]}` : 'Worked out: no verdict';
  const options = [{ value: '', label: auto }, ...(Object.keys(FIT_LABEL) as Fit[]).map((f) => ({ value: f, label: `Set: ${FIT_LABEL[f]}` }))];

  return (
    <Panel title="Fit" aside={<FitBadge fit={fit} overridden={overridden} />}>
      {!target && <p className="text-sm text-ink-3">Link this application to a target to see how well it fits.</p>}
      {target && !checks.length && <p className="text-sm text-ink-3">“{target.title}” has no criteria yet. Add pay, locations or must-haves to it.</p>}
      {checks.length > 0 && (
        <ul className="flex flex-col gap-2.5">
          {checks.map((c) => (
            <li key={c.label} className="flex items-start gap-2.5">
              <span className={cx('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full', MARK[c.result].className)}>
                <Icon name={MARK[c.result].icon} size={11} strokeWidth={2.2} />
              </span>
              <span className="min-w-0 text-sm">
                <span className="text-ink">{c.label}</span>
                <span className="block text-xs text-ink-4">{c.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <Select aria-label="Fit" compact className="mt-1" value={app.fitOverride ?? ''} options={options} onChange={(v) => apply(setFitOverride(app.id, (v || undefined) as Fit | undefined))} />
    </Panel>
  );
}
