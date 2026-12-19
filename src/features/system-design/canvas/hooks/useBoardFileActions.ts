import { useCallback } from 'react';
import { useReactFlow } from '@xyflow/react';
import type { SystemDesignSpec } from '../../content/types';
import { boardToSpec, specToBoard } from '../model/serializer';
import { downloadSpec, readSpecFile, type BoardStorage } from '../model/storage';
import { EMPTY_BOARD } from '../model/types';
import type { BoardApi } from './useBoard';

interface Options {
  board: BoardApi;
  storage: BoardStorage;
  storageKey: string;
  reference?: SystemDesignSpec;
}

/** Whole-board commands: load reference, export, import, clear. Confirms before destroying work. */
export function useBoardFileActions({ board, storage, storageKey, reference }: Options) {
  const { fitView } = useReactFlow();
  const isEmpty = board.board.nodes.length === 0;

  const show = useCallback(
    (spec: SystemDesignSpec) => {
      board.replace(specToBoard(spec));
      requestAnimationFrame(() => fitView({ padding: 0.12, duration: 300 }));
    },
    [board, fitView],
  );

  const loadReference = useCallback(() => {
    if (!reference) return;
    if (isEmpty || confirm('Replace your board with the reference design?')) show(reference);
  }, [reference, isEmpty, show]);

  const exportBoard = useCallback(() => downloadSpec(boardToSpec(board.board), `${storageKey}-board.json`), [board.board, storageKey]);

  const importBoard = useCallback(
    async (file: File) => {
      try {
        show(await readSpecFile(file));
      } catch (error) {
        alert(`Couldn’t import that file. ${(error as Error).message}`);
      }
    },
    [show],
  );

  const clearBoard = useCallback(() => {
    if (isEmpty || !confirm('Clear the board? This can’t be undone.')) return;
    board.replace(EMPTY_BOARD);
    storage.clear(storageKey);
  }, [isEmpty, board, storage, storageKey]);

  return { loadReference, exportBoard, importBoard, clearBoard };
}
