import { useEffect, useRef, useState } from 'react';
import { useNodesInitialized, useReactFlow } from '@xyflow/react';

/** Room kept clear for floating islands (top hint/toolbar, bottom walkthrough bar). */
const ISLAND_PADDING = { top: '72px', bottom: '96px', left: '32px', right: '32px' } as const;

/**
 * Fit the board to the screen once, after React Flow has measured every node.
 * Fitting earlier uses estimated sizes and crops the diagram; fitting again later would fight the user.
 */
export function useFitOnce(enabled: boolean) {
  const ready = useNodesInitialized();
  const { fitView } = useReactFlow();
  const done = useRef(!enabled);
  const [fitted, setFitted] = useState(!enabled);

  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    void fitView({ padding: ISLAND_PADDING, maxZoom: 1.1 }).then(() => setFitted(true));
  }, [ready, fitView]);

  /** False until the first fit, so the board can stay hidden instead of flashing at the wrong zoom. */
  return fitted;
}
