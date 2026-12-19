import { useEffect, useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Drawer } from '../../../../design-system/Drawer';
import { saveTarget } from '../../model/edits';
import type { Target } from '../../model/types';
import { apply } from '../../store/useTracker';
import { TargetFields } from './TargetFields';

type Props = { target: Target | null; isNew: boolean; onClose: () => void };

/** Create or edit a target. Nothing is saved until you press Save. */
export function TargetDrawer({ target, isNew, onClose }: Props) {
  const [draft, setDraft] = useState<Target | null>(target);
  // Keep the last draft while the drawer slides out.
  useEffect(() => {
    if (target) setDraft(target);
  }, [target]);

  const save = () => {
    if (!draft?.title.trim()) return;
    apply(saveTarget({ ...draft, title: draft.title.trim() }));
    onClose();
  };

  return (
    <Drawer
      open={target !== null}
      title={isNew ? 'New target' : 'Edit target'}
      onClose={onClose}
      onSubmit={save}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={!draft?.title.trim()}>
            {isNew ? 'Add target' : 'Save'}
          </Button>
        </>
      }
    >
      {draft && <TargetFields value={draft} onChange={(patch) => setDraft({ ...draft, ...patch })} />}
    </Drawer>
  );
}
