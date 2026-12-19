import { useCallback, useMemo, useState } from 'react';
import type { DesignFlow } from '../../content/types';
import type { Board } from '../model/types';

/** Steps through a request flow and derives a "spotlight" view of the board for it. */
export function useWalkthrough(flows: DesignFlow[], board: Board) {
  const [flowId, setFlowId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const flow = flows.find((f) => f.id === flowId) ?? null;

  const start = useCallback((id: string) => {
    setFlowId(id);
    setStep(0);
  }, []);
  const stop = useCallback(() => setFlowId(null), []);
  const total = flow?.steps.length ?? 0;
  const next = useCallback(() => setStep((s) => Math.min(s + 1, total - 1)), [total]);
  const prev = useCallback(() => setStep((s) => Math.max(s - 1, 0)), []);

  const view = useMemo<Board>(() => {
    if (!flow) return board;
    const flowEdges = new Set(flow.steps.map((s) => s.edge));
    const current = board.edges.find((e) => e.id === flow.steps[step]?.edge);
    const touched = new Set(board.edges.filter((e) => flowEdges.has(e.id)).flatMap((e) => [e.source, e.target]));
    return {
      nodes: board.nodes.map((n) => ({
        ...n,
        data: { ...n.data, dimmed: !touched.has(n.id), focused: n.id === current?.source || n.id === current?.target },
      })),
      edges: board.edges.map((e) => ({
        ...e,
        animated: e.id === current?.id,
        className: [e.className, flowEdges.has(e.id) ? 'edge--flow' : 'edge--dim', e.id === current?.id && 'edge--current']
          .filter(Boolean)
          .join(' '),
      })),
    };
  }, [flow, board, step]);

  return { flows, flow, step, total, start, stop, next, prev, view };
}

export type WalkthroughApi = ReturnType<typeof useWalkthrough>;
