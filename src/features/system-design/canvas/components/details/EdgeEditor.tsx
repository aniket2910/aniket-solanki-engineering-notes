import { Button } from '@/features/system-design/ui/Button';
import { Sheet } from '@/features/system-design/ui/Island';
import type { Connection } from '../../model/types';

interface EdgeEditorProps {
  edge: Connection;
  editable: boolean;
  onChange: (patch: { label?: string; async?: boolean }) => void;
  onDelete: () => void;
  onClose: () => void;
}

/** Describe what flows over a connection, and whether it is a synchronous call or an event. */
export function EdgeEditor({ edge, editable, onChange, onDelete, onClose }: EdgeEditorProps) {
  const label = typeof edge.label === 'string' ? edge.label : '';
  const isAsync = !!edge.data?.async;

  if (!editable) {
    return (
      <Sheet title={label || 'Connection'} subtitle={isAsync ? 'Asynchronous — event or queue' : 'Synchronous request'} onClose={onClose}>
        <p className="muted">Pick a flow at the bottom to see this connection in context.</p>
      </Sheet>
    );
  }

  return (
    <Sheet title="Connection" subtitle="What flows here?" onClose={onClose}>
      <label className="field">
        Label
        <input placeholder="POST /rides, location events…" value={label} onChange={(e) => onChange({ label: e.target.value })} autoFocus />
      </label>
      <label className="check">
        <input type="checkbox" checked={isAsync} onChange={(e) => onChange({ async: e.target.checked })} />
        Asynchronous (queue or event) — drawn dashed
      </label>
      <div className="sheet__actions">
        <Button variant="danger" icon="trash" onClick={onDelete}>
          Remove
        </Button>
      </div>
    </Sheet>
  );
}
