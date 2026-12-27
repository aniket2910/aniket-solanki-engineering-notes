// What the tracker store holds.

import { emptyTracker } from '../model/empty';
import { emptyHistory, type Direction, type History } from '../model/history';
import type { TrackerData } from '../model/types';
import type { TrackerStore } from './backends';

export type TrackerState = {
  phase: 'loading' | 'ready' | 'error';
  data: TrackerData;
  kind: TrackerStore['kind'];
  where: string;
  saving: boolean;
  /** Last problem worth showing: a failed save, or a reload after another tab changed things. */
  message: string;
  history: History;
  /** The last change worth offering to undo or redo. */
  notice: { text: string; action: Direction } | null;
  /** Goes up on every undo and redo, so a page editing its own copy knows to read it again. */
  restores: number;
};

export const initialState = (): TrackerState => ({ phase: 'loading', data: emptyTracker(), kind: 'postgres', where: '', saving: false, message: '', history: emptyHistory(), notice: null, restores: 0 });
