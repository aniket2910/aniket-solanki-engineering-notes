import { IconButton } from '../../../../design-system/IconButton';
import { Sortable } from '../../../../design-system/Sortable';
import { cx } from '../../../../shared/lib/cx';
import { checkBullet } from '../../../tracker/model/lanes';
import { bulletOf } from '../../../tracker/model/resume';
import type { TrackerData } from '../../../tracker/model/types';
import { useResumeDraft } from '../../../tracker/ui/resume/useResumeDraft';
import { arrangeKeys, fromKeys, idOf, isRoleKey } from '../../model/arrange';

/**
 * The picked bullets under their roles, in resume order. Drag a bullet to reorder it, or past a role
 * to show it under that role on this resume (a win from your last job can lead your current one).
 */
export function ExperienceArranger({ data, compact }: { data: TrackerData; compact?: boolean }) {
  const r = useResumeDraft();
  const keys = arrangeKeys(data.roles, data.accomplishments, r.picked, r.layout);
  const role = (id: string) => data.roles.find((x) => x.id === id);
  const acc = (id: string) => data.accomplishments.find((a) => a.id === id);
  const name = (k: string) => (isRoleKey(k) ? (role(idOf(k))?.title ?? 'Selected work') : (acc(idOf(k))?.title ?? 'bullet'));

  if (!r.picked.length) return <p className="text-sm text-ink-4">Tick bullets in the Builder, or tailor to a job. They appear here under their roles, ready to arrange.</p>;

  return (
    <Sortable items={keys} onReorder={(next) => r.arrange(fromKeys(next, data.accomplishments, r.layout))} label="Experience bullets in resume order" fixed={isRoleKey} name={name}>
      {(k, handle) => {
        if (isRoleKey(k)) {
          const x = role(idOf(k));
          const empty = isRoleKey(keys[keys.indexOf(k) + 1] ?? 'role:');
          return (
            <div className="flex items-baseline justify-between gap-2 px-1 pt-3 pb-1">
              <span className="text-xs font-semibold tracking-wide text-ink-2 uppercase">{x ? `${x.title} · ${x.company}` : 'Selected work'}</span>
              {empty && <span className="text-xs text-ink-4">drag a bullet here</span>}
            </div>
          );
        }
        const a = acc(idOf(k));
        if (!a) return null;
        const movedFrom = r.layout.placement[a.id] ? role(a.roleId ?? '') : undefined;
        const problem = checkBullet(bulletOf(a))[0];
        return (
          <div className="group flex items-start gap-1.5 rounded-m border border-line bg-surface py-2 pr-1.5 pl-1 shadow-s transition-colors hover:border-line-strong">
            {handle}
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
              <span className={cx('text-sm text-ink-2', compact && 'line-clamp-2')}>{bulletOf(a)}</span>
              {movedFrom && <span className="text-xs text-accent">Moved here from {movedFrom.title}, for this resume only</span>}
              {problem && <span className="text-xs text-viz-2">{problem}</span>}
            </span>
            <IconButton icon="close" label={`Take “${a.title}” off this resume`} small onClick={() => r.toggle(a.id)} className="opacity-60 group-hover:opacity-100" />
          </div>
        );
      }}
    </Sortable>
  );
}
