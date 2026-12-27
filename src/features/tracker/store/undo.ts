// Undo and redo for everything on Track and Me, from the keyboard, the buttons or the message
// shown after a delete. The history lasts until the app is closed or reloaded.

import { useState } from 'react';
import { flushAutosaves } from '../../../shared/lib/useAutosave';
import { travel, type Direction } from '../model/history';
import { getTracker, restore } from './useTracker';

export function step(direction: Direction) {
  flushAutosaves(); // typing that is still waiting to be saved becomes the step to undo
  const { history, data } = getTracker();
  const next = travel(history, data, direction);
  if (!next) return;
  const what = direction === 'undo' ? 'Undone' : 'Redone';
  restore(next.data, next.history, { text: next.label ? `${what}: ${next.label}` : what, action: direction === 'undo' ? 'redo' : 'undo' });
}

/** For a page that edits its own copy: calls `reset` when an undo or redo changed the stored one. */
export function useRestored(restores: number, reset: () => void) {
  const [seen, setSeen] = useState(restores);
  if (seen === restores) return;
  setSeen(restores);
  reset();
}
