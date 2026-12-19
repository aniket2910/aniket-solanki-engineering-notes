import { useSyncExternalStore } from 'react';
import { runAi } from '../../../ai/api';
import { contextFor } from '../../model/assistantContext';
import { onApp, stepsFor, type Step } from '../../model/assistantSteps';
import type { Plan, Turn } from '../../model/assistantTypes';
import { isoToday } from '../../model/empty';
import type { Application } from '../../model/types';
import { apply, getTracker } from '../../store/useTracker';

// The conversation lives outside the component, so moving between Track tabs keeps it.
type State = { turns: Turn[]; steps: Step[]; busy: boolean; error: string };
let state: State = { turns: [], steps: [], busy: false, error: '' };
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((n) => n());
};
const subscribe = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));

const KEEP = 6;
const said = (turns: Turn[]) => turns.slice(-KEEP).map((t) => `${t.who === 'you' ? 'User' : 'Assistant'}: ${t.text}`).join('\n');
const add = (turn: Turn) => set({ turns: [...state.turns, turn] });

/** Sends what you said with a compact view of your data; the reply and previewed steps come back. */
async function send(text: string, year: number) {
  if (!text.trim() || state.busy) return;
  const ctx = contextFor(getTracker().data, year);
  const history = said(state.turns);
  add({ who: 'you', text });
  set({ steps: [], busy: true, error: '' });
  try {
    const { result: plan } = await runAi<Plan>('assistant', { text, today: isoToday(), apps: ctx.apps, targets: ctx.targets, history });
    const steps = stepsFor(plan, getTracker().data, ctx.refs);
    add({ who: 'assistant', text: plan.reply || (steps.length ? 'Here is what I will change:' : 'I did not find anything to change.') });
    set({ steps });
  } catch (err) {
    set({ error: err instanceof Error ? err.message : 'The assistant could not answer.' });
  } finally {
    set({ busy: false });
  }
}

/** Runs every step that can run, in order, and notes it in the conversation. */
function confirm() {
  const ready = state.steps.filter((s) => s.edit);
  for (const s of ready) apply(s.edit!);
  set({ steps: [] });
  add({ who: 'assistant', text: `Done: ${ready.map((s) => s.label).join('; ')}.` });
}

const actions = {
  confirm,
  /** When two applications matched, the one you picked. */
  pick: (key: string, app: Application) => set({ steps: state.steps.map((s) => (s.key === key ? onApp(app, s.action, key) : s)) }),
  drop: (key: string) => set({ steps: state.steps.filter((s) => s.key !== key) }),
  discard: () => set({ steps: [] }),
  reset: () => set({ turns: [], steps: [], error: '' }),
};

export function useAssistant(year: number) {
  const s = useSyncExternalStore(subscribe, () => state);
  return { ...s, ...actions, send: (text: string) => send(text, year) };
}
