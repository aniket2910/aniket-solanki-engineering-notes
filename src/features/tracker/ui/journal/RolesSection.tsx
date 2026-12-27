import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { EmptyState } from '../../../../design-system/EmptyState';
import { Icon } from '../../../../design-system/Icon';
import { IconButton } from '../../../../design-system/IconButton';
import { blankRole, removeRole, saveRole } from '../../model/journal';
import type { Role, TrackerData } from '../../model/types';
import { apply } from '../../store/useTracker';
import { EditDrawer, type Editing } from './EditDrawer';
import { RoleFields } from './RoleFields';

const month = (ym?: string) => (ym ? new Date(`${ym}-01T00:00`).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : 'now');

/** Your jobs, newest first. Accomplishments hang off them; the resume builder groups by them. */
export function RolesSection({ data }: { data: TrackerData }) {
  const [editing, setEditing] = useState<Editing<Role>>(null);

  const remove = (r: Role) => {
    if (window.confirm(`Delete ${r.title} at ${r.company}? Its accomplishments stay, without a role.`)) apply(removeRole(r.id), `Deleted ${r.title}`);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-ink-3">Every job you have held. New accomplishments go under your current one.</p>
        <Button variant="primary" onClick={() => setEditing({ item: blankRole(), isNew: true })}>
          <Icon name="plus" size={15} />
          Role
        </Button>
      </div>
      {data.roles.length ? (
        <ol className="flex flex-col gap-3 border-l border-line pl-6">
          {data.roles.map((r) => {
            const n = data.accomplishments.filter((a) => a.roleId === r.id).length;
            return (
              <li key={r.id} className="relative rounded-lg border border-line bg-surface p-5 shadow-s">
                <span className="absolute top-6 -left-[1.9rem] size-2.5 rounded-full border-2 border-bg bg-accent" />
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-ink">
                      {r.title} <span className="font-normal text-ink-3">at {r.company}</span>
                    </h3>
                    <p className="text-xs text-ink-4">
                      {[`${month(r.start)} – ${month(r.end)}`, r.location, `${n} accomplishment${n === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <IconButton icon="pencil" label={`Edit ${r.title}`} onClick={() => setEditing({ item: r, isNew: false })} small />
                  <IconButton icon="trash" label={`Delete ${r.title}`} onClick={() => remove(r)} small />
                </div>
                {r.summary && <p className="mt-3 text-sm whitespace-pre-wrap text-ink-2">{r.summary}</p>}
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyState icon="briefcase" title="No roles yet">
          Add your current job first. Accomplishments and resume bullets get grouped under it.
        </EmptyState>
      )}
      <EditDrawer
        editing={editing}
        noun="role"
        valid={(d) => !!d.company.trim() && !!d.title.trim() && !!d.start}
        onSave={(d) => apply(saveRole({ ...d, company: d.company.trim(), title: d.title.trim() }))}
        onClose={() => setEditing(null)}
      >
        {(d, set) => <RoleFields value={d} onChange={set} />}
      </EditDrawer>
    </div>
  );
}
