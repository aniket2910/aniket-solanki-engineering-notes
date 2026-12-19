import { useEffect, useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Drawer } from '../../../../design-system/Drawer';
import { saveApplication } from '../../model/edits';
import type { Application, Target } from '../../model/types';
import { apply } from '../../store/useTracker';
import { FactsFields } from './FactsFields';
import { OpeningFields } from './OpeningFields';

type Props = { app: Application | null; isNew: boolean; targets: Target[]; onClose: () => void; onSaved?: (a: Application) => void };

/** Add or edit an application. Changing the status here logs it on the timeline, like the status control does. */
export function ApplicationDrawer({ app, isNew, targets, onClose, onSaved }: Props) {
  const [draft, setDraft] = useState<Application | null>(app);
  // Keep the last draft while the drawer slides out.
  useEffect(() => {
    if (app) setDraft(app);
  }, [app]);
  const target = targets.find((t) => t.id === draft?.targetId);

  const save = () => {
    if (!draft?.company.trim()) return;
    const clean = {
      ...draft,
      company: draft.company.trim(),
      role: draft.role.trim(),
      endedAtRound: draft.status === 'rejected-after-interview' ? draft.endedAtRound.trim() : '',
    };
    apply(saveApplication(clean));
    onSaved?.(clean);
    onClose();
  };

  return (
    <Drawer
      open={app !== null}
      title={isNew ? 'New application' : `Edit ${app?.company ?? ''}`}
      onClose={onClose}
      onSubmit={save}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={!draft?.company.trim()}>
            {isNew ? 'Add application' : 'Save'}
          </Button>
        </>
      }
    >
      {draft && (
        <>
          <OpeningFields value={draft} targets={targets} onChange={(p) => setDraft({ ...draft, ...p })} />
          <FactsFields value={draft.facts} target={target} onChange={(p) => setDraft({ ...draft, facts: { ...draft.facts, ...p } })} />
        </>
      )}
    </Drawer>
  );
}
