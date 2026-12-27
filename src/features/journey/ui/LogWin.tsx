import { useState } from 'react';
import { Button } from '../../../design-system/Button';
import { Icon } from '../../../design-system/Icon';
import { today } from '../../dsa/progress/dates';
import { blankAccomplishment, saveAccomplishment } from '../../tracker/model/journal';
import type { Accomplishment, Role } from '../../tracker/model/types';
import { apply } from '../../tracker/store/useTracker';
import { AccomplishmentFields } from '../../tracker/ui/journal/AccomplishmentFields';
import { EditDrawer, type Editing } from '../../tracker/ui/journal/EditDrawer';
import { confirmed } from '../model/qualities';

/** Adds a win for this month in the role you have now. */
export function LogWin({ roles }: { roles: Role[] }) {
  const [editing, setEditing] = useState<Editing<Accomplishment>>(null);
  const start = () => setEditing({ item: { ...blankAccomplishment(Number(today().slice(0, 4)), roles.find((r) => !r.end)?.id), month: Number(today().slice(5, 7)) }, isNew: true });
  return (
    <>
      <Button onClick={start}><Icon name="plus" size={15} />Log a win</Button>
      <EditDrawer editing={editing} noun="entry" valid={(d) => !!d.title.trim()} onSave={(d) => apply(saveAccomplishment({ ...confirmed(d), title: d.title.trim() }))} onClose={() => setEditing(null)}>
        {(d, change) => <AccomplishmentFields value={d} roles={roles} onChange={change} />}
      </EditDrawer>
    </>
  );
}
