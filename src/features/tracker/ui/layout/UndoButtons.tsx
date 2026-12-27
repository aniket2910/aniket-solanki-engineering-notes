import { IconButton } from '../../../../design-system/IconButton';
import { step } from '../../store/undo';
import { useTracker } from '../../store/useTracker';

/** Undo and redo for Track and Me. */
export function UndoButtons() {
  const { history } = useTracker();
  return (
    <span className="inline-flex">
      <IconButton icon="undo" label="Undo (⌘Z)" small disabled={!history.past.length} onClick={() => step('undo')} />
      <IconButton icon="redo" label="Redo (⇧⌘Z)" small disabled={!history.future.length} onClick={() => step('redo')} />
    </span>
  );
}
