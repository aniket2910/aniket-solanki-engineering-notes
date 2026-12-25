import { useSyncExternalStore } from 'react';
import type { Lane } from '../../model/journalTypes';
import type { ResumeJob, Tailor } from '../../model/tailor';
import type { TemplateId } from '../../../me/model/templates';
import { emptyLayout, type Layout } from '../../../me/model/arrange';

// The resume being put together: the focus, the bullets in your order, how this one resume is
// arranged (bullets moved between roles, which skills and header items show), and the job it is for.
// Shared by the builder and the document, and kept while you move around the app.
type Draft = { lane: Lane; picked: string[]; layout: Layout; company: string; summary: string; template: TemplateId; tailor?: Tailor; job?: ResumeJob; approved: boolean };
let draft: Draft = { lane: 'fullstack', picked: [], layout: emptyLayout(), company: '', summary: '', template: 'classic', approved: false };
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
  arrange: ({ picked, placement }: { picked: string[]; placement: Record<string, string> }) => set({ picked, layout: { ...draft.layout, placement } }),
  setLayout: (patch: Partial<Layout>) => set({ layout: { ...draft.layout, ...patch } }),
  setCompany: (company: string) => set({ company }),
  setSummary: (summary: string) => set({ summary }),
  setTemplate: (template: TemplateId) => set({ template }),
  setTailor: (tailor?: Tailor) => set({ tailor, approved: false }),
  /** Start on a job from Job Scout. The bullets you had picked stay until you pick again. */
  setJob: (job?: ResumeJob) => set(job ? { job, lane: job.lane, company: job.company, tailor: undefined, approved: false } : { job }),
  /** You approve the tailored choice: its bullets, order, lane, company and summary become the draft. */
  approve: () => draft.tailor && set({ approved: true, picked: draft.tailor.picks.map((p) => p.id), lane: draft.tailor.lane, company: draft.tailor.company || draft.company, summary: draft.tailor.summary }),
};

export function useResumeDraft() {
  return { ...useSyncExternalStore(subscribe, () => draft), ...actions };
}
