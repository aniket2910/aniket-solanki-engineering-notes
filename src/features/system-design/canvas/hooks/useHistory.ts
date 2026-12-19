import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { boardToSpec, specToBoard } from '../model/serializer';
import type { BoardApi } from './useBoard';

const SETTLE_MS = 350;
const LIMIT = 100;

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && /^(INPUT|TEXTAREA)$/.test(t.tagName);

/**
 * Undo/redo for a board. Snapshots are taken once the board settles, so a whole drag or a burst
 * of typing becomes one step. View-only state (selection, sizes) is excluded by the serializer.
 */
export function useHistory(board: BoardApi) {
  const snapshot = useMemo(() => JSON.stringify(boardToSpec(board.board)), [board.board]);
  const latest = useRef(snapshot);
  const committed = useRef(snapshot);
  const past = useRef<string[]>([]);
  const future = useRef<string[]>([]);
  const restoring = useRef(false);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  latest.current = snapshot;

  const commit = useCallback(() => {
    if (latest.current === committed.current) return;
    past.current = [...past.current, committed.current].slice(-LIMIT);
    future.current = [];
    committed.current = latest.current;
    rerender();
  }, []);

  useEffect(() => {
    if (restoring.current) {
      restoring.current = false;
      committed.current = snapshot;
      return;
    }
    const timer = setTimeout(commit, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [snapshot, commit]);

  const travel = useCallback(
    (from: { current: string[] }, to: { current: string[] }) => {
      commit();
      const target = from.current.at(-1);
      if (target === undefined) return;
      from.current = from.current.slice(0, -1);
      to.current = [...to.current, committed.current];
      restoring.current = true;
      board.replace(specToBoard(JSON.parse(target)));
      rerender();
    },
    [board, commit],
  );

  const undo = useCallback(() => travel(past, future), [travel]);
  const redo = useCallback(() => travel(future, past), [travel]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || isTyping(e.target)) return;
      const key = e.key.toLowerCase();
      if (key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (key === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  return { undo, redo, canUndo: past.current.length > 0, canRedo: future.current.length > 0 };
}

export type HistoryApi = ReturnType<typeof useHistory>;
