import '@xyflow/react/dist/style.css';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ReactFlowProvider, type XYPosition } from '@xyflow/react';
import { useHotkey } from '@/shared/hooks/useHotkey';
import { cx } from '@/shared/lib/cx';
import type { SystemDesignSpec, SystemMeta } from '../content/types';
import { CanvasStage } from './components/CanvasStage';
import { Library } from './components/Library';
import { PracticeSheet } from './components/PracticeSheet';
import { PracticeToolbar } from './components/PracticeToolbar';
import { useAutosave } from './hooks/useAutosave';
import { useBoard } from './hooks/useBoard';
import { useBoardFileActions } from './hooks/useBoardFileActions';
import { useHistory } from './hooks/useHistory';
import { usePlacement } from './hooks/usePlacement';
import { useSelection } from './hooks/useSelection';
import { specToBoard } from './model/serializer';
import { syncedBoardStorage, type BoardStorage } from './model/storage';
import { boards } from '../sync/state';
import { EMPTY_BOARD } from './model/types';
import './canvas.css';
import './canvas-chrome.css';

interface PracticeCanvasProps {
  storageKey: string;
  meta?: SystemMeta;
  reference?: SystemDesignSpec;
  storage?: BoardStorage;
  /** Interview mode: no brief, checklist or revision notes — just the board and its tools. */
  clean?: boolean;
}

/** A whiteboard for interview practice: library, timer, brief, autosave. */
export function PracticeCanvas(props: PracticeCanvasProps) {
  // Saved boards come from Postgres; open the board once they are here, so it starts from your copy.
  const status = boards.useStatus();
  if (status !== 'ready' && !props.storage) {
    return <div className="canvas canvas--practice canvas__status">{status === 'error' ? `Boards could not load: ${boards.error()}` : 'Loading your board…'}</div>;
  }
  return (
    <ReactFlowProvider>
      <PracticeBoard {...props} />
    </ReactFlowProvider>
  );
}

function PracticeBoard({ storageKey, meta, reference, storage = syncedBoardStorage, clean = false }: PracticeCanvasProps) {
  const initial = useMemo(() => {
    const saved = storage.load(storageKey);
    return saved ? specToBoard(saved) : EMPTY_BOARD;
  }, [storage, storageKey]);
  const board = useBoard(initial);
  const selection = useSelection(board.board);
  const history = useHistory(board);
  const files = useBoardFileActions({ board, storage, storageKey, reference });
  const container = useRef<HTMLDivElement>(null);
  const place = usePlacement(container);
  const [libraryOpen, setLibraryOpen] = useState(() => window.innerWidth > 720);
  const [briefOpen, setBriefOpen] = useState(() => !!meta && window.innerWidth > 1100);

  useAutosave(storageKey, board.board, storage);
  useHotkey('Escape', () => (selection.selection ? selection.clear() : setBriefOpen(false)));

  const add = useCallback(
    (kind: string, position?: XYPosition) => selection.selectNode(board.addComponent(kind, position ?? place(board.board.nodes.length))),
    [board, place, selection],
  );

  return (
    <div className={cx('canvas canvas--practice', (selection.selection || briefOpen) && 'has-sheet')} ref={container}>
      <CanvasStage view={board.board} board={board} selection={selection} editable onDropComponent={add}>
        <PracticeToolbar
          history={history}
          libraryOpen={libraryOpen}
          briefOpen={briefOpen}
          hasReference={!!reference}
          onToggleLibrary={() => setLibraryOpen((o) => !o)}
          onToggleBrief={clean ? undefined : () => (selection.clear(), setBriefOpen((o) => !o))}
          onLoadReference={files.loadReference}
          onExport={files.exportBoard}
          onImport={files.importBoard}
          onClear={files.clearBoard}
        />
        {libraryOpen && <Library onAdd={add} />}
        {board.board.nodes.length === 0 && (
          <div className="canvas__empty" aria-hidden>
            <p className="canvas__empty-title">Start with the client.</p>
            <p>Drag components in from the library. Pull from any dot on a component to connect it.</p>
          </div>
        )}
        <PracticeSheet board={board} selection={selection} briefOpen={briefOpen} onCloseBrief={() => setBriefOpen(false)} meta={meta} reference={reference} clean={clean} />
      </CanvasStage>
    </div>
  );
}
