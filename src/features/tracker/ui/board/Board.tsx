import { AnimatePresence } from 'motion/react';
import { COLUMNS } from '../../model/status';
import { BoardColumn } from './BoardColumn';
import { EndingChooser } from './EndingChooser';
import { MoveToast } from './MoveToast';
import type { Row } from './rows';
import { useBoardMove } from './useBoardMove';

/**
 * Kanban by status, left to right. Drag a card to another column (or Alt + arrow on a focused
 * card) to move it. Every ending (rejected, withdrawn, ghosted) shares the last column.
 */
export function Board({ rows }: { rows: Row[] }) {
  const moves = useBoardMove(rows.map((r) => r.app));
  return (
    <div className="-mx-6 overflow-x-auto px-6 pb-4">
      <div className="grid min-w-max auto-cols-[15.5rem] grid-flow-col gap-4">
        {COLUMNS.map((col) => (
          <BoardColumn
            key={col.id}
            id={col.id}
            label={col.label}
            cards={rows.filter((r) => col.statuses.includes(r.app.status))}
            onDrop={moves.move}
            onStep={moves.step}
          />
        ))}
      </div>
      <AnimatePresence>{moves.endingFor && <EndingChooser key="ending" app={moves.endingFor} onPick={moves.end} />}</AnimatePresence>
      <AnimatePresence>{moves.toast && <MoveToast key={moves.toast.text} toast={moves.toast} onClose={moves.dismiss} />}</AnimatePresence>
    </div>
  );
}
