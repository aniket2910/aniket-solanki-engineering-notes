import { useEffect } from 'react';
import { useReactFlow } from '@xyflow/react';

/** Leaves room for the right-hand sheet so framed nodes are never hidden behind it. */
const SHEET_PADDING = { top: '80px', bottom: '110px', left: '40px', right: '400px' } as const;

/** Smoothly pan/zoom so the given nodes are in view whenever the set changes. */
export function useFrameNodes(ids: string[] | null) {
  const { fitView } = useReactFlow();
  const key = ids?.join('|') ?? '';

  useEffect(() => {
    if (!key) return;
    const wide = window.innerWidth > 900;
    void fitView({
      nodes: key.split('|').map((id) => ({ id })),
      padding: wide ? SHEET_PADDING : 0.2,
      maxZoom: 1,
      duration: 450,
    });
  }, [key, fitView]);
}
