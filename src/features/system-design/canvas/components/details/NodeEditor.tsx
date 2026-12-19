import { Button } from '@/features/system-design/ui/Button';
import { Sheet } from '@/features/system-design/ui/Island';
import { getCatalogItem } from '../../catalog';
import type { ComponentNode, ComponentNodeData } from '../../model/types';
import { RevisionCard } from './RevisionCard';

interface NodeEditorProps {
  node: ComponentNode;
  onChange: (patch: Partial<ComponentNodeData>) => void;
  onDelete: () => void;
  onClose: () => void;
  /** Hide the study notes (interview mode). */
  hideRevision?: boolean;
}

/** Edit a practice component — and write down why you chose it, as you would say it out loud. */
export function NodeEditor({ node, onChange, onDelete, onClose, hideRevision }: NodeEditorProps) {
  const { data } = node;
  const isNote = data.kind === 'note';

  return (
    <Sheet title={isNote ? 'Note' : getCatalogItem(data.kind).label} subtitle="Selected component" onClose={onClose}>
      <label className="field">
        {isNote ? 'Text' : 'Name'}
        <input value={data.label} onChange={(e) => onChange({ label: e.target.value })} autoFocus />
      </label>
      {!isNote && (
        <>
          <label className="field">
            Technology
            <input placeholder="PostgreSQL, Redis, Kafka…" value={data.tech ?? ''} onChange={(e) => onChange({ tech: e.target.value })} />
          </label>
          <label className="field">
            Why this choice?
            <textarea
              rows={5}
              placeholder="The requirement it serves, what you rejected, what it costs."
              value={data.why ?? ''}
              onChange={(e) => onChange({ why: e.target.value })}
            />
          </label>
        </>
      )}
      <Button variant="danger" icon="trash" onClick={onDelete}>
        Remove
      </Button>
      {!hideRevision && <RevisionCard kind={data.kind} />}
    </Sheet>
  );
}
