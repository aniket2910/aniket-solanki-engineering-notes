import { useCallback, useMemo } from 'react';
import { addEdge, useEdgesState, useNodesState, type Connection as FlowConnection, type XYPosition } from '@xyflow/react';
import { connectionStyle, createConnection, createNode } from '../model/factory';
import type { Board, ComponentNode, ComponentNodeData, Selection } from '../model/types';

/** Owns the nodes/edges of a board and exposes intention-revealing operations on them. */
export function useBoard(initial: Board) {
  const [nodes, setNodes, onNodesChange] = useNodesState<ComponentNode>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initial.edges);

  const connect = useCallback((link: FlowConnection) => setEdges((es) => addEdge(createConnection(link), es)), [setEdges]);

  const addComponent = useCallback(
    (kind: string, position: XYPosition) => {
      const node = { ...createNode(kind, position), selected: true };
      setNodes((ns) => [...ns.map((n) => ({ ...n, selected: false })), node]);
      return node.id;
    },
    [setNodes],
  );

  const updateNode = useCallback(
    (id: string, patch: Partial<ComponentNodeData>) =>
      setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n))),
    [setNodes],
  );

  const updateEdge = useCallback(
    (id: string, patch: { label?: string; async?: boolean }) =>
      setEdges((es) =>
        es.map((e) => {
          if (e.id !== id) return e;
          const style = patch.async === undefined ? {} : connectionStyle(patch.async);
          return { ...e, ...style, label: patch.label ?? e.label };
        }),
      ),
    [setEdges],
  );

  const remove = useCallback(
    (selection: Selection) => {
      if (!selection) return;
      if (selection.type === 'edge') return setEdges((es) => es.filter((e) => e.id !== selection.id));
      setNodes((ns) => ns.filter((n) => n.id !== selection.id));
      setEdges((es) => es.filter((e) => e.source !== selection.id && e.target !== selection.id));
    },
    [setNodes, setEdges],
  );

  const replace = useCallback(
    (board: Board) => {
      setNodes(board.nodes);
      setEdges(board.edges);
    },
    [setNodes, setEdges],
  );

  const board = useMemo<Board>(() => ({ nodes, edges }), [nodes, edges]);

  return useMemo(
    () => ({ board, onNodesChange, onEdgesChange, connect, addComponent, updateNode, updateEdge, remove, replace }),
    [board, onNodesChange, onEdgesChange, connect, addComponent, updateNode, updateEdge, remove, replace],
  );
}

export type BoardApi = ReturnType<typeof useBoard>;
