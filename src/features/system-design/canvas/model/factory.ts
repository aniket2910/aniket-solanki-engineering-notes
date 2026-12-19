import { MarkerType, type Connection as FlowConnection, type XYPosition } from '@xyflow/react';
import { getCatalogItem } from '../catalog';
import type { ComponentNode, ComponentNodeData, Connection } from './types';

let sequence = 0;
/** Short, collision-resistant ids for user-created elements. */
export const createId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(sequence++).toString(36)}`;

/** Visual defaults shared by every connection, so reference and practice boards look identical. */
export const connectionStyle = (async = false): Pick<Connection, 'type' | 'markerEnd' | 'className' | 'data'> => ({
  type: 'smoothstep',
  markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14 },
  className: async ? 'edge--async' : undefined,
  data: { async },
});

/** Factory for board nodes: defaults come from the catalog so every kind is created the same way. */
export function createNode(kind: string, position: XYPosition, data: Partial<ComponentNodeData> = {}): ComponentNode {
  const defaultLabel = kind === 'note' ? 'Assumption…' : getCatalogItem(kind).label;
  return {
    id: createId(kind),
    type: 'component',
    position,
    data: { kind, label: defaultLabel, ...data },
  };
}

/** Factory for connections drawn by the user. */
export function createConnection(link: FlowConnection, async = false): Connection {
  return { ...link, id: createId('e'), ...connectionStyle(async) } as Connection;
}
