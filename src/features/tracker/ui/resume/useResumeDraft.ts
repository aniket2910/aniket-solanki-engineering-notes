import { useSyncExternalStore } from 'react';
import type { Lane } from '../../model/journalTypes';
import type { Tailor } from '../../model/tailor';

// The resume being put together: the lane, the bullets in your order, and the job it is for.
// Shared by the builder and the document, and kept while you move around the app.
type Draft = { lane: Lane; picked: string[]; company: string; summary: string; tailor?: Tailor; approved: boolean };
let draft: Draft = { lane: 'fullstack', picked: [], company: '', summary: '', approved: false };
const listeners = new Set<() => void>();
const set = (patch: Partial<Draft>) => {
  draft = { ...draft, ...patch };
  listeners.forEach((n) => n());
};
const subscribe = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));

const actions = {
  setLane: (lane: Lane) => set({ lane }),
  setPicked: (picked: string[]) => set({ picked }),
  toggle: (id: string) => set({ picked: draft.picked.includes(id) ? draft.picked.filter((p) => p !== id) : [...draft.picked, id] }),
  /** Moves a picked bullet up (-1) or down (+1). */
  move: (id: string, by: -1 | 1) => {
    const p = [...draft.picked];
    const i = p.indexOf(id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= p.length) return;
    [p[i], p[j]] = [p[j], p[i]];
    set({ picked: p });
  },
  setCompany: (company: string) => set({ company }),
  setSummary: (summary: string) => set({ summary }),
  setTailor: (tailor?: Tailor) => set({ tailor, approved: false }),
  /** You approve the tailored choice: its bullets, order, lane, company and summary become the draft. */
  approve: () => draft.tailor && set({ approved: true, picked: draft.tailor.picks.map((p) => p.id), lane: draft.tailor.lane, company: draft.tailor.company || draft.company, summary: draft.tailor.summary }),
};

export function useResumeDraft() {
  return { ...useSyncExternalStore(subscribe, () => draft), ...actions };
}
