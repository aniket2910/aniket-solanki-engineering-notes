// Undo and redo for the tracker, as pure functions. A step keeps the document as it was; unchanged
// parts are shared between documents, so a long history costs little memory.

import type { TrackerData } from './types.ts';

type Step = { data: TrackerData; label: string };
export type History = { past: Step[]; future: Step[] };
export type Direction = 'undo' | 'redo';

export const MAX_STEPS = 100;
export const emptyHistory = (): History => ({ past: [], future: [] });

/** Remembers `before`, the document a change was made to. A new change ends what could be redone. */
export const record = (h: History, before: TrackerData, label = ''): History => ({ past: [...h.past, { data: before, label }].slice(-MAX_STEPS), future: [] });

/** One step back or forward. The current revision is kept, so the save is accepted. Undefined when there is nowhere to go. */
export function travel(h: History, now: TrackerData, direction: Direction): { history: History; data: TrackerData; label: string } | undefined {
  const [from, to] = direction === 'undo' ? [h.past, h.future] : [h.future, h.past];
  const step = from.at(-1);
  if (!step) return undefined;
  const left = from.slice(0, -1);
  const added = [...to, { data: now, label: step.label }];
  return { history: direction === 'undo' ? { past: left, future: added } : { past: added, future: left }, data: { ...step.data, rev: now.rev }, label: step.label };
}
