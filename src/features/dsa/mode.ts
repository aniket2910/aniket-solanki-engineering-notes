// Practice hides the answer, complexity and interview script until you reveal them.
// Revise opens everything, for reading fast the night before.

import { useSyncExternalStore } from 'react';
import { safeStorage } from '../../shared/lib/safeStorage';

export type Mode = 'practice' | 'revise';
const KEY = 'en:dsa-mode';
let current: Mode = safeStorage.get(KEY) === 'revise' ? 'revise' : 'practice';
const listeners = new Set<() => void>();

export function setMode(next: Mode) {
  current = next;
  safeStorage.set(KEY, next);
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useMode = () => useSyncExternalStore(subscribe, () => current);
