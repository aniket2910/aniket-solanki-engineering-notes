import type { Board } from './types';

/** Dim everything except `ids` (and the edges between them). Pure: returns a new view of the board. */
export function spotlight(board: Board, ids: Set<string>): Board {
  return {
    nodes: board.nodes.map((n) => ({ ...n, data: { ...n.data, dimmed: !ids.has(n.id), focused: ids.has(n.id) } })),
    edges: board.edges.map((e) => ({
      ...e,
      className: [e.className, ids.has(e.source) && ids.has(e.target) ? 'edge--flow' : 'edge--dim'].filter(Boolean).join(' '),
    })),
  };
}
