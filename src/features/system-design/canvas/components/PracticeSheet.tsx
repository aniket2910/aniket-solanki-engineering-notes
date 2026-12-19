import type { SystemDesignSpec, SystemMeta } from '../../content/types';
import type { BoardApi } from '../hooks/useBoard';
import type { SelectionApi } from '../hooks/useSelection';
import { PracticeBrief } from './brief/PracticeBrief';
import { EdgeEditor } from './details/EdgeEditor';
import { NodeEditor } from './details/NodeEditor';

interface PracticeSheetProps {
  board: BoardApi;
  selection: SelectionApi;
  briefOpen: boolean;
  onCloseBrief: () => void;
  meta?: SystemMeta;
  reference?: SystemDesignSpec;
  clean?: boolean;
}

/** Decides which right-hand sheet to show: selection editors win over the brief. */
export function PracticeSheet({ board, selection, briefOpen, onCloseBrief, meta, reference, clean }: PracticeSheetProps) {
  const { node, edge } = selection;
  const removeSelected = () => {
    board.remove(selection.selection);
    selection.clear();
  };

  if (node) {
    return <NodeEditor key={node.id} node={node} onChange={(p) => board.updateNode(node.id, p)} onDelete={removeSelected} onClose={selection.clear} hideRevision={clean} />;
  }
  if (edge) {
    return <EdgeEditor key={edge.id} edge={edge} editable onChange={(p) => board.updateEdge(edge.id, p)} onDelete={removeSelected} onClose={selection.clear} />;
  }
  if (briefOpen) {
    return <PracticeBrief meta={meta} reference={reference} nodes={board.board.nodes} onClose={onCloseBrief} />;
  }
  return null;
}
