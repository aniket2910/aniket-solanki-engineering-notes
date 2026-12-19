import { useCallback, useState, type DragEvent, type ReactNode } from 'react';
import { useFitOnce } from '../hooks/useFitOnce';
import { Background, BackgroundVariant, ConnectionMode, Controls, ReactFlow, useReactFlow, type XYPosition } from '@xyflow/react';
import type { BoardApi } from '../hooks/useBoard';
import type { SelectionApi } from '../hooks/useSelection';
import type { Board } from '../model/types';
import { nodeTypes } from './ComponentNodeView';
import { LIBRARY_MIME } from './dnd';

interface CanvasStageProps {
  /** What to render (may be a decorated view of the real board, e.g. during a walkthrough). */
  view: Board;
  board: Pick<BoardApi, 'onNodesChange' | 'onEdgesChange' | 'connect'>;
  selection: SelectionApi;
  editable: boolean;
  onDropComponent?: (kind: string, position: XYPosition) => void;
  /** Floating islands rendered above the canvas. */
  children?: ReactNode;
}

/** The infinite canvas. Knows nothing about practice vs reference — those are composed around it. */
export function CanvasStage({ view, board, selection, editable, onDropComponent, children }: CanvasStageProps) {
  const { screenToFlowPosition } = useReactFlow();
  // Fit once on mount only if there is something to show; never re-fit while the user is drawing.
  const [fitOnMount] = useState(view.nodes.length > 0);
  const fitted = useFitOnce(fitOnMount);

  const onDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const onDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      const kind = e.dataTransfer.getData(LIBRARY_MIME);
      if (!kind || !onDropComponent) return;
      const point = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      onDropComponent(kind, { x: point.x - 90, y: point.y - 24 });
    },
    [onDropComponent, screenToFlowPosition],
  );

  return (
    <div className={fitted ? 'stage' : 'stage is-fitting'}>
      <ReactFlow
        nodes={view.nodes}
        edges={view.edges}
        nodeTypes={nodeTypes}
        onNodesChange={board.onNodesChange}
        onEdgesChange={board.onEdgesChange}
        onConnect={editable ? board.connect : undefined}
        nodesConnectable={editable}
        connectionMode={ConnectionMode.Loose}
        onDragOver={editable ? onDragOver : undefined}
        onDrop={editable ? onDrop : undefined}
        onNodeClick={(_, node) => selection.selectNode(node.id)}
        onEdgeClick={(_, edge) => selection.selectEdge(edge.id)}
        onPaneClick={selection.clear}
        deleteKeyCode={editable ? ['Backspace', 'Delete'] : null}
        minZoom={0.2}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} />
        <Controls position="bottom-left" orientation="horizontal" showInteractive={false} />
      </ReactFlow>
      {children}
    </div>
  );
}
