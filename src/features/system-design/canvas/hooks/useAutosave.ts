import { useEffect } from 'react';
import { boardToSpec } from '../model/serializer';
import type { BoardStorage } from '../model/storage';
import type { Board } from '../model/types';

/** Debounced persistence of a board. Storage is injected so it can be swapped or disabled. */
export function useAutosave(key: string | undefined, board: Board, storage: BoardStorage, delayMs = 400) {
  useEffect(() => {
    if (!key) return;
    const timer = setTimeout(() => storage.save(key, boardToSpec(board)), delayMs);
    return () => clearTimeout(timer);
  }, [key, board, storage, delayMs]);
}
