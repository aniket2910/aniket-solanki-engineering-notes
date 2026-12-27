import { useState } from 'react';
import { EmptyState } from '../../design-system/EmptyState';
import { Stagger, StaggerItem } from '../../design-system/Stagger';
import { removeTarget } from '../../features/tracker/model/edits';
import { blankTarget } from '../../features/tracker/model/empty';
import type { Target } from '../../features/tracker/model/types';
import { apply, useTracker } from '../../features/tracker/store/useTracker';
import { useTrackView } from '../../features/tracker/store/useTrackView';
import { AddByHand } from '../../features/tracker/ui/assistant/AddByHand';
import { TargetCard } from '../../features/tracker/ui/targets/TargetCard';
import { TargetDrawer } from '../../features/tracker/ui/targets/TargetDrawer';

/** What you are aiming for this year. Each target's criteria drive the fit verdict on its applications. */
export default function TargetsView() {
  const { data } = useTracker();
  const { year } = useTrackView();
  const [editing, setEditing] = useState<{ target: Target; isNew: boolean } | null>(null);
  const targets = data.targets.filter((t) => t.year === year);

  const remove = (t: Target) => {
    const n = data.applications.filter((a) => a.targetId === t.id).length;
    const note = n ? ` Its ${n} application${n === 1 ? '' : 's'} will stay, without a target.` : '';
    if (window.confirm(`Delete the target “${t.title}”?${note}`)) apply(removeTarget(t.id), `Deleted “${t.title}”`);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-ink-3">
          A target is what you want from a role this year. Each application is checked against its target: pay, location, stack, your bare minimum and
          your deal-breakers.
        </p>
        <AddByHand what="Target" onClick={() => setEditing({ target: blankTarget(year), isNew: true })} />
      </div>

      {targets.length ? (
        <Stagger className="grid gap-4 md:grid-cols-2">
          {targets.map((t) => (
            <StaggerItem key={t.id}>
              <TargetCard target={t} apps={data.applications} onEdit={() => setEditing({ target: t, isNew: false })} onRemove={() => remove(t)} />
            </StaggerItem>
          ))}
        </Stagger>
      ) : (
        <EmptyState icon="target" title={`No targets for ${year}`}>
          Say it, for example “My target is SDE-2 Frontend”, with the pay floor, locations and must-haves you care about.
        </EmptyState>
      )}

      <TargetDrawer target={editing?.target ?? null} isNew={editing?.isNew ?? false} onClose={() => setEditing(null)} />
    </div>
  );
}
