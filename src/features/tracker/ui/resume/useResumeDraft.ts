import { useSyncExternalStore } from 'react';
import type { Lane } from '../../model/journalTypes';
import type { ResumeJob, Tailor } from '../../model/tailor';
import type { Placement } from '../../../me/model/arrange';

// The bullets being picked for a new resume: the focus, their order, any moved to another role, and
// the job it is for. Kept while you move around the app; "Open in the editor" turns it into a resume.
type Draft = { lane: Lane; picked: string[]; placement: Placement; company: string; summary: string; tailor?: Tailor; job?: ResumeJob; approved: boolean };
let draft: Draft = { lane: 'fullstack', picked: [], placement: {}, company: '', summary: '', approved: false };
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
  /** The bullets' new order and roles, from the arranger. */
  arrange: ({ picked, placement }: { picked: string[]; placement: Placement }) => set({ picked, placement }),
  setTailor: (tailor?: Tailor) => set({ tailor, approved: false }),
  /** Start on a job from Job Scout. The bullets you had picked stay until you pick again. */
  setJob: (job?: ResumeJob) => set(job ? { job, lane: job.lane, company: job.company, tailor: undefined, approved: false } : { job }),
  /** You approve the tailored choice: its bullets, order, lane, company and summary become the draft. */
  approve: () => draft.tailor && set({ approved: true, picked: draft.tailor.picks.map((p) => p.id), lane: draft.tailor.lane, company: draft.tailor.company || draft.company, summary: draft.tailor.summary }),
};

export function useResumeDraft() {
  return { ...useSyncExternalStore(subscribe, () => draft), ...actions };
}
