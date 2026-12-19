import { useSyncExternalStore } from 'react';
import { runAi } from '../../../ai/api';
import type { Review } from '../../model/aiTypes';
import type { Turn } from '../../model/assistantTypes';
import { draftOf, mergeDraft, roundFrom, type DebriefDraft, type DebriefTurn } from '../../model/debriefChat';
import { setReview } from '../../model/aiEdits';
import { saveRound } from '../../model/edits';
import { isoToday } from '../../model/empty';
import { reviewInput } from '../../model/roundPlan';
import { ROUND_KIND } from '../../model/rounds';
import type { Application, Round } from '../../model/types';
import { apply, getTracker } from '../../store/useTracker';
import { shortDate } from '../options';

// One debrief at a time, kept outside the page so it survives moving around the app.
type State = { appId: string; base: Round | null; isNew: boolean; turns: Turn[]; draft: DebriefDraft | null; done: boolean; busy: boolean; reviewing: boolean; saved: string; error: string };
const EMPTY: State = { appId: '', base: null, isNew: false, turns: [], draft: null, done: false, busy: false, reviewing: false, saved: '', error: '' };
let state = EMPTY;
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((n) => n());
};
const subscribe = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));
const say = (who: Turn['who'], text: string) => set({ turns: [...state.turns, { who, text }] });
const app = () => getTracker().data.applications.find((a) => a.id === state.appId);
const fail = (err: unknown, fallback: string) => set({ error: err instanceof Error ? err.message : fallback });

export type Start = 'logged' | 'next' | 'new';

function opener(r: Round, how: Start): string {
  if (how === 'next') return `How did ${r.title || `the ${ROUND_KIND[r.kind]} round`} go? Tell me when it was, how long it ran, what they asked and what you answered.`;
  if (how === 'new') return 'Which round was it, and how did it go? Start anywhere: how long it ran, what they asked, what you answered.';
  return `How did the ${ROUND_KIND[r.kind]} round on ${shortDate(r.on)} go? Talk me through it from the start: how long it ran, what they asked and what you answered.`;
}

/** Opens a debrief of a logged round, of the next one in the process, or of a round not logged yet. */
function start(appId: string, base: Round, how: Start) {
  const d = draftOf(base);
  const draft = how === 'logged' ? d : { ...d, on: undefined, kind: how === 'next' ? d.kind : undefined };
  state = { ...EMPTY, appId, base, isNew: how !== 'logged', draft };
  say('assistant', opener(base, how));
}

async function send(text: string) {
  const a = app();
  if (!a || !state.draft || state.busy) return;
  const history = state.turns.slice(-8).map((t) => `${t.who === 'you' ? 'Candidate' : 'Coach'}: ${t.text}`).join('\n');
  say('you', text);
  set({ busy: true, error: '' });
  try {
    const { result } = await runAi<DebriefTurn>('debrief-chat', { text, history, today: isoToday(), company: a.company, role: a.role, draft: state.draft });
    set({ draft: mergeDraft(state.draft!, result.draft), done: result.done });
    say('assistant', result.ask || (result.done ? 'That is everything. Save the round when it looks right.' : 'Anything else from the round?'));
  } catch (err) {
    fail(err, 'The debrief could not answer.');
  } finally {
    set({ busy: false });
  }
}

/** Saves the round, then asks for a review of it straight away (I14). */
async function save(reviewToo: boolean) {
  const a = app();
  if (!a || !state.base || !state.draft) return;
  const round = roundFrom(state.base, state.draft);
  apply(saveRound(a.id, round));
  set({ saved: round.id, done: true });
  say('assistant', reviewToo ? 'Saved. Reviewing your answers now…' : 'Saved.');
  if (!reviewToo) return;
  set({ reviewing: true, error: '' });
  try {
    const { result } = await runAi<Review>('review', reviewInput(a, round));
    apply(setReview(a.id, round.id, result));
    say('assistant', `Review ready: ${result.gaps.length} gap${result.gaps.length === 1 ? '' : 's'} and ${result.revise.length} thing${result.revise.length === 1 ? '' : 's'} to practise. They also show up under Insights.`);
  } catch (err) {
    fail(err, 'The review did not come back. Ask for it again from the round.');
  } finally {
    set({ reviewing: false });
  }
}

const actions = { start, send: (t: string) => void send(t), save: (reviewToo: boolean) => void save(reviewToo), close: () => set(EMPTY) };

export function useDebrief(a: Application) {
  const s = useSyncExternalStore(subscribe, () => state);
  return { ...s, ...actions, mine: s.appId === a.id };
}
