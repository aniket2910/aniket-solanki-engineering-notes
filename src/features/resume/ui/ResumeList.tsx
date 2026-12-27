import { Button } from '../../../design-system/Button';
import { EmptyState } from '../../../design-system/EmptyState';
import { Icon } from '../../../design-system/Icon';
import { IconButton } from '../../../design-system/IconButton';
import { removeResume } from '../../tracker/model/journal';
import { resumeUsage } from '../../tracker/model/resume';
import type { ResumeVersion, TrackerData } from '../../tracker/model/types';
import { apply } from '../../tracker/store/useTracker';
import { pct } from '../../tracker/ui/insights/StatBars';
import { shortDate } from '../../tracker/ui/options';

type Props = { data: TrackerData; onOpen: (id: string) => void; onCopy: (r: ResumeVersion) => void; onEdit: (r: ResumeVersion) => void };

/** Each resume you made or sent, and how often it got you an interview. */
export function ResumeList({ data, onOpen, onCopy, onEdit }: Props) {
  const usage = resumeUsage(data.resumes, data.applications);
  if (!usage.length)
    return (
      <EmptyState icon="note" title="No resumes yet">
        Press New resume: it starts with your saved roles, bullets, skills and education, ready to edit.
      </EmptyState>
    );
  const remove = (r: ResumeVersion) => window.confirm(`Delete the resume “${r.name}”? Applications keep the name they list.`) && apply(removeResume(r.id), `Deleted the resume “${r.name}”`);

  return (
    <ul className="flex flex-col gap-3">
      {usage.map(({ resume: r, apps, interviewed }) => (
        <li key={r.id} className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface p-5 shadow-s">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-ink">{r.name}</h3>
            <p className="text-xs text-ink-4">
              {[shortDate(r.createdOn), data.targets.find((t) => t.id === r.targetId)?.title, r.link, `${apps.length} application${apps.length === 1 ? '' : 's'}`, apps.length ? `${pct(interviewed, apps.length)} reached an interview` : '']
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          {r.page && (
            <>
              <Button small variant="primary" onClick={() => onOpen(r.id)}>
                <Icon name="pencil" size={13} />
                Open and edit
              </Button>
              <Button small onClick={() => onCopy(r)}>
                Make a copy
              </Button>
            </>
          )}
          <div className="flex gap-1">
            <IconButton icon="sliders" label={`Name and notes of ${r.name}`} onClick={() => onEdit(r)} small />
            <IconButton icon="trash" label={`Delete ${r.name}`} onClick={() => remove(r)} small />
          </div>
        </li>
      ))}
    </ul>
  );
}
