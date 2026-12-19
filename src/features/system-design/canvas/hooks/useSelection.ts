import { useCallback, useMemo, useState } from 'react';
import type { Board, Selection } from '../model/types';

/** Tracks the single selected node or edge and resolves it against the current board. */
export function useSelection(board: Board) {
  const [selection, setSelection] = useState<Selection>(null);

  const selectNode = useCallback((id: string) => setSelection({ type: 'node', id }), []);
  const selectEdge = useCallback((id: string) => setSelection({ type: 'edge', id }), []);
  const clear = useCallback(() => setSelection(null), []);

  const node = selection?.type === 'node' ? board.nodes.find((n) => n.id === selection.id) ?? null : null;
  const edge = selection?.type === 'edge' ? board.edges.find((e) => e.id === selection.id) ?? null : null;

  return useMemo(() => ({ selection, node, edge, selectNode, selectEdge, clear }), [selection, node, edge, selectNode, selectEdge, clear]);
}

export type SelectionApi = ReturnType<typeof useSelection>;
