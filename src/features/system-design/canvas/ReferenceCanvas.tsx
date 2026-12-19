import '@xyflow/react/dist/style.css';
import { useMemo } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { useHotkey } from '@/shared/hooks/useHotkey';
import { cx } from '@/shared/lib/cx';
import type { SystemDesignSpec } from '../content/types';
import { CanvasStage } from './components/CanvasStage';
import { ChecklistSheet } from './components/ChecklistSheet';
import { EdgeEditor } from './components/details/EdgeEditor';
import { NodeDetails } from './components/details/NodeDetails';
import { WalkthroughBar } from './components/WalkthroughBar';
import { useBoard } from './hooks/useBoard';
import { useChecklistLens } from './hooks/useChecklistLens';
import { useFrameNodes } from './hooks/useFrameNodes';
import { useSelection } from './hooks/useSelection';
import { useWalkthrough } from './hooks/useWalkthrough';
import { specToBoard } from './model/serializer';
import './canvas.css';
import './canvas-chrome.css';

/** Explore a finished design: click components for the reasoning, trace requests, check principles. */
export function ReferenceCanvas({ design }: { design: SystemDesignSpec }) {
  return (
    <ReactFlowProvider>
      <ReferenceBoard design={design} />
    </ReactFlowProvider>
  );
}

function ReferenceBoard({ design }: { design: SystemDesignSpec }) {
  const initial = useMemo(() => specToBoard(design), [design]);
  const board = useBoard(initial);
  const selection = useSelection(board.board);
  const walk = useWalkthrough(design.flows ?? [], board.board);
  const lens = useChecklistLens(design.checklist ?? [], board.board);
  useFrameNodes(lens.active?.nodes ?? null);

  const closeTop = () => (selection.selection ? selection.clear() : lens.open ? lens.close() : walk.stop());
  useHotkey('Escape', closeTop);
  useHotkey('ArrowRight', walk.next, !!walk.flow);
  useHotkey('ArrowLeft', walk.prev, !!walk.flow);

  const openChecklist = () => {
    walk.stop();
    selection.clear();
    lens.show();
  };
  const hasSheet = !!selection.selection || lens.open;

  return (
    <div className={cx('canvas canvas--reference', hasSheet && 'has-sheet')}>
      <CanvasStage view={lens.view ?? walk.view} board={board} selection={selection} editable={false}>
        {!hasSheet && !walk.flow && <p className="canvas__hint">Select any component to see why it’s there.</p>}
        {!lens.open && <WalkthroughBar walk={walk} onOpenChecklist={design.checklist?.length ? openChecklist : undefined} />}
        {selection.node && <NodeDetails node={selection.node} onClose={selection.clear} />}
        {selection.edge && (
          <EdgeEditor edge={selection.edge} editable={false} onChange={() => {}} onDelete={() => {}} onClose={selection.clear} />
        )}
        {lens.open && !selection.selection && <ChecklistSheet lens={lens} />}
      </CanvasStage>
    </div>
  );
}
