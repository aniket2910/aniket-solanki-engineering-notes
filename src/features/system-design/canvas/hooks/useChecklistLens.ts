import { useCallback, useMemo, useState } from 'react';
import type { DesignChecklistItem } from '../../content/types';
import { spotlight } from '../model/spotlight';
import type { Board } from '../model/types';

/** "Design checklist" lens: pick a principle and spotlight the components that satisfy it. */
export function useChecklistLens(items: DesignChecklistItem[], board: Board) {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = items.find((i) => i.id === activeId) ?? null;

  const view = useMemo(() => (active ? spotlight(board, new Set(active.nodes)) : null), [active, board]);
  const toggle = useCallback((id: string) => setActiveId((current) => (current === id ? null : id)), []);
  const show = useCallback(() => setOpen(true), []);
  const close = useCallback(() => {
    setOpen(false);
    setActiveId(null);
  }, []);

  return { items, open, active, view, toggle, show, close };
}

export type ChecklistLensApi = ReturnType<typeof useChecklistLens>;
