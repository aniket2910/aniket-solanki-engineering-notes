// Whether AI is available, shared by every AI control. With no provider (or no local server)
// the controls stay hidden and the app works by hand (F8).

import { useEffect, useState, useSyncExternalStore } from 'react';
import { fetchAiConfig, runAi, type AiConfig } from './api';

type AiState = { phase: 'loading' | 'no-server' | 'ready'; config: AiConfig | null };

let state: AiState = { phase: 'loading', config: null };
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

export function setAiConfig(config: AiConfig | null) {
  state = { phase: config ? 'ready' : 'no-server', config };
  listeners.forEach((n) => n());
}

const load = () => (loading ??= fetchAiConfig().then(setAiConfig));
const subscribe = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));

export function useAi() {
  const s = useSyncExternalStore(subscribe, () => state);
  useEffect(() => void load(), []);
  return { ...s, on: s.config !== null && s.config.provider !== 'none' };
}

/** One AI call with its busy and error state, for a button. */
export function useAiTask<T>() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (task: string, input: Record<string, unknown>): Promise<T | null> => {
    setBusy(true);
    setError('');
    try {
      return (await runAi<T>(task, input)).result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The AI request failed.');
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { run, busy, error, clear: () => setError('') };
}
