import { useSyncExternalStore } from 'react';
import { runAi } from '../../../ai/api';
import type { Turn } from '../../model/assistantTypes';
import { isoToday } from '../../model/empty';
import { blankAccomplishment, saveAccomplishment } from '../../model/journal';
import { blankWin, mergeWin, toAccomplishment, type WinDraft, type WinTurn } from '../../model/journalChat';
import { apply, getTracker } from '../../store/useTracker';

// One journal conversation at a time, kept outside the page so switching tabs keeps it.
type State = { open: boolean; turns: Turn[]; draft: WinDraft; done: boolean; busy: boolean; error: string; saved: string };
const OPENER = 'What happened? A win at work, a promotion, a bonus, an award or a certification. Start anywhere.';
const fresh = (year?: number): State => ({ open: true, turns: [{ who: 'assistant', text: OPENER }], draft: blankWin(year), done: false, busy: false, error: '', saved: '' });
let state: State = { ...fresh(), open: false };
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((n) => n());
};
const subscribe = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));
const say = (who: Turn['who'], text: string) => set({ turns: [...state.turns, { who, text }] });

async function send(text: string, year: number) {
  if (state.busy) return;
  const { roles } = getTracker().data;
  const history = state.turns.slice(-8).map((t) => `${t.who === 'you' ? 'Them' : 'You'}: ${t.text}`).join('\n');
  say('you', text);
  set({ busy: true, error: '', saved: '' });
  try {
    const input = { text, history, today: isoToday(), year: String(year), roles: roles.map((r) => `${r.title} at ${r.company}${r.end ? '' : ' (current)'}`), draft: state.draft };
    const { result } = await runAi<WinTurn>('journal-chat', input);
    set({ draft: mergeWin(state.draft, result.draft), done: result.done });
    say('assistant', result.ask || 'Anything else about it?');
  } catch (err) {
    set({ error: err instanceof Error ? err.message : 'The journal could not answer.' });
  } finally {
    set({ busy: false });
  }
}

/** Saves the entry and starts the next one, keeping the conversation on screen. */
function save(year: number) {
  const { roles } = getTracker().data;
  const acc = toAccomplishment(blankAccomplishment(year), state.draft, roles);
  apply(saveAccomplishment(acc));
  set({ ...fresh(state.draft.year ?? year), turns: [...state.turns, { who: 'assistant', text: `Saved “${acc.title}” to ${acc.year}. What else?` }], saved: acc.title });
}

export function useJournalChat(year: number) {
  const s = useSyncExternalStore(subscribe, () => state);
  return {
    ...s,
    start: () => (state = fresh(year), set({})),
    close: () => set({ open: false }),
    send: (text: string) => void send(text, year),
    save: () => save(year),
  };
}
