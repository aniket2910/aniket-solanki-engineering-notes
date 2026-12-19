import type { DesignEdgeSpec, DesignNodeSpec, SystemDesignSpec } from '../../content/types';
import { connectionStyle } from './factory';
import type { Board, ComponentNode, Connection } from './types';

/** design.json → board. The same format is used for reference designs, exports and autosave. */
export function specToBoard(spec: SystemDesignSpec): Board {
  const nodes: ComponentNode[] = spec.nodes.map(({ id, x, y, ...data }) => ({
    id,
    type: 'component',
    position: { x, y },
    data,
  }));
  const edges: Connection[] = spec.edges.map((e) => ({
    id: e.id,
    source: e.from,
    target: e.to,
    label: e.label,
    ...connectionStyle(e.async),
  }));
  return { nodes, edges };
}

/** Drop empty values so exported JSON stays clean and diff-friendly. */
function compact<T extends object>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0)),
  ) as T;
}

/** board → design.json (view-only flags are stripped). */
export function boardToSpec({ nodes, edges }: Board): SystemDesignSpec {
  return {
    nodes: nodes.map(({ id, position, data }) =>
      compact<DesignNodeSpec>({
        id,
        kind: data.kind,
        label: data.label,
        x: Math.round(position.x),
        y: Math.round(position.y),
        tech: data.tech,
        why: data.why,
        alternatives: data.alternatives,
        tradeoffs: data.tradeoffs,
        concerns: data.concerns,
      }),
    ),
    edges: edges.map((e) =>
      compact<DesignEdgeSpec>({
        id: e.id,
        from: e.source,
        to: e.target,
        label: typeof e.label === 'string' ? e.label : undefined,
        async: e.data?.async || undefined,
      }),
    ),
  };
}

export function isDesignSpec(value: unknown): value is SystemDesignSpec {
  const v = value as SystemDesignSpec | null;
  return !!v && Array.isArray(v.nodes) && Array.isArray(v.edges);
}
