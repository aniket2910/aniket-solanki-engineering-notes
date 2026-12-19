// What you were looking at on the Track page (year, board or list, filters), remembered in this browser.

import { useSyncExternalStore } from 'react';
import { safeStorage } from '../../../shared/lib/safeStorage';
import { currentYear, emptyFilter } from '../model/empty';
import type { TrackerFilter } from '../model/types';

export type TrackView = { year: number; layout: 'board' | 'list'; filter: TrackerFilter };

const KEY = 'en:track-view';

function load(): TrackView {
  const base: TrackView = { year: currentYear(), layout: 'board', filter: emptyFilter() };
  try {
    const saved = JSON.parse(safeStorage.get(KEY) ?? 'null') as Partial<TrackView> | null;
    return saved ? { ...base, ...saved, filter: { ...base.filter, ...saved.filter } } : base;
  } catch {
    return base;
  }
}

let view = load();
const listeners = new Set<() => void>();

export function setView(patch: Partial<TrackView>) {
  view = { ...view, ...patch };
  safeStorage.set(KEY, JSON.stringify(view));
  listeners.forEach((notify) => notify());
}

export const setFilter = (patch: Partial<TrackerFilter>) => setView({ filter: { ...view.filter, ...patch } });

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useTrackView = () => useSyncExternalStore(subscribe, () => view);
