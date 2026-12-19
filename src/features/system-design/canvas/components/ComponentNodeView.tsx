import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Icon } from '@/design-system/Icon';
import { cx } from '@/shared/lib/cx';
import { getCatalogItem } from '../catalog';
import type { ComponentNode } from '../model/types';

const SIDES = [Position.Top, Position.Right, Position.Bottom, Position.Left];

/** A component on the board: monochrome icon, label, and the technology (or kind) as a caption. */
function ComponentNodeView({ data, selected }: NodeProps<ComponentNode>) {
  const item = getCatalogItem(data.kind);
  const isNote = data.kind === 'note';

  return (
    <div
      className={cx(
        'node',
        isNote && 'node--note',
        selected && 'is-selected',
        data.dimmed && 'is-dimmed',
        data.focused && 'is-focused',
      )}
    >
      {SIDES.map((side) => (
        <Handle key={side} id={side} type="source" position={side} className="node__handle" />
      ))}
      {!isNote && (
        <span className="node__icon">
          <Icon name={item.icon} size={18} />
        </span>
      )}
      <span className="node__text">
        <span className="node__label">{data.label}</span>
        {!isNote && <span className="node__caption">{data.tech || item.label}</span>}
      </span>
    </div>
  );
}

export const ComponentNodeMemo = memo(ComponentNodeView);
export const nodeTypes = { component: ComponentNodeMemo };
