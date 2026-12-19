// Revision progress, kept in this browser's localStorage. One store, many readers.

import { useSyncExternalStore } from 'react';
import { safeStorage } from '../../../shared/lib/safeStorage';
import type { ProgressState } from './types';

const KEY = 'en:dsa-progress';
export const emptyProgress = (): ProgressState => ({ version: 1, items: {}, days: {}, drafts: {} });

function load(): ProgressState {
  try {
    const parsed = JSON.parse(safeStorage.get(KEY) ?? 'null') as ProgressState | null;
    return parsed?.version === 1 ? { ...emptyProgress(), ...parsed } : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

let state = load();
const listeners = new Set<() => void>();

export const getProgress = () => state;

export function commit(next: ProgressState) {
  state = next;
  safeStorage.set(KEY, JSON.stringify(state));
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useProgress(): ProgressState {
  return useSyncExternalStore(subscribe, getProgress);
}
