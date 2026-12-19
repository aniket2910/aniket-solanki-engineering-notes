import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '../../../../design-system/Button';
import { Drawer } from '../../../../design-system/Drawer';

export type Editing<T> = { item: T; isNew: boolean } | null;

type Props<T> = {
  editing: Editing<T>;
  /** "accomplishment", "role": used in the title and the save button. */
  noun: string;
  valid: (draft: T) => boolean;
  onSave: (draft: T) => void;
  onClose: () => void;
  children: (draft: T, set: (patch: Partial<T>) => void) => ReactNode;
};

/** Create or edit one journal record in a drawer. Nothing is saved until you press Save. */
export function EditDrawer<T>({ editing, noun, valid, onSave, onClose, children }: Props<T>) {
  const [draft, setDraft] = useState<T | null>(editing?.item ?? null);
  // Keep the last draft while the drawer slides out.
  useEffect(() => {
    if (editing) setDraft(editing.item);
  }, [editing]);

  const ok = draft !== null && valid(draft);
  const save = () => {
    if (!ok) return;
    onSave(draft);
    onClose();
  };

  return (
    <Drawer
      open={editing !== null}
      title={editing?.isNew ? `New ${noun}` : `Edit ${noun}`}
      onClose={onClose}
      onSubmit={save}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={!ok}>
            {editing?.isNew ? `Add ${noun}` : 'Save'}
          </Button>
        </>
      }
    >
      {draft && children(draft, (patch) => setDraft({ ...draft, ...patch }))}
    </Drawer>
  );
}
