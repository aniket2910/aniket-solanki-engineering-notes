import type { Edge, Node } from '@xyflow/react';
import type { DesignConcern } from '../../content/types';

export interface ComponentNodeData extends Record<string, unknown> {
  kind: string;
  label: string;
  tech?: string;
  why?: string;
  alternatives?: string[];
  tradeoffs?: string[];
  concerns?: DesignConcern[];
  /** View-only flags set by the walkthrough; never persisted. */
  dimmed?: boolean;
  focused?: boolean;
}

export interface ConnectionData extends Record<string, unknown> {
  async?: boolean;
}

export type ComponentNode = Node<ComponentNodeData, 'component'>;
export type Connection = Edge<ConnectionData>;

export interface Board {
  nodes: ComponentNode[];
  edges: Connection[];
}

export type Selection = { type: 'node'; id: string } | { type: 'edge'; id: string } | null;

export const EMPTY_BOARD: Board = { nodes: [], edges: [] };
