import { EmptyState } from '../../../../design-system/EmptyState';
import { IconButton } from '../../../../design-system/IconButton';
import { removeResume } from '../../model/journal';
import { resumeUsage } from '../../model/resume';
import type { ResumeVersion, TrackerData } from '../../model/types';
import { apply } from '../../store/useTracker';
import { pct } from '../insights/StatBars';
import { shortDate } from '../options';

type Props = { data: TrackerData; onEdit: (r: ResumeVersion) => void };

/** Each resume you sent, and how often it got you an interview. */
export function ResumeVersions({ data, onEdit }: Props) {
  const usage = resumeUsage(data.resumes, data.applications);
  if (!usage.length)
    return (
      <EmptyState icon="note" title="No resume versions yet">
        Save one from the builder, or add one by hand. Then type its name in an application's Resume field to see how it does.
      </EmptyState>
    );

  const remove = (r: ResumeVersion) => {
    if (window.confirm(`Delete the version “${r.name}”? Applications keep the name they list.`)) apply(removeResume(r.id));
  };

  return (
    <ul className="flex flex-col gap-3">
      {usage.map(({ resume: r, apps, interviewed }) => {
        const target = data.targets.find((t) => t.id === r.targetId);
        return (
          <li key={r.id} className="flex flex-wrap items-center gap-4 rounded-l border border-line bg-surface p-5 shadow-s">
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-ink">{r.name}</h3>
              <p className="text-xs text-ink-4">{[shortDate(r.createdOn), target?.title, r.link].filter(Boolean).join(' · ')}</p>
            </div>
            <dl className="flex gap-6 text-right">
              <div>
                <dt className="text-xs text-ink-4">Sent</dt>
                <dd className="text-lg font-semibold text-ink tabular-nums">{apps.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-4">Interview rate</dt>
                <dd className="text-lg font-semibold text-accent tabular-nums">{apps.length ? pct(interviewed, apps.length) : '–'}</dd>
              </div>
            </dl>
            <div className="flex gap-1">
              <IconButton icon="pencil" label={`Edit ${r.name}`} onClick={() => onEdit(r)} small />
              <IconButton icon="trash" label={`Delete ${r.name}`} onClick={() => remove(r)} small />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
