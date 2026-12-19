import { useCallback, useEffect, useState } from 'react';
import { ROUND_KIND } from '../../model/rounds';
import { restoreApp, setStatus } from '../../model/edits';
import { COLUMNS, STATUS } from '../../model/status';
import type { Application, Status } from '../../model/types';
import { apply } from '../../store/useTracker';

export type Toast = { text: string; undo: () => void };

/** The round an application most likely ended at: its last logged round, if any. */
const lastRound = (a: Application) => {
  const r = a.rounds.at(-1);
  return r ? r.title || ROUND_KIND[r.kind] : '';
};

/**
 * Moving cards between board columns. A drop on a stage column sets that stage; a drop on
 * Closed asks which ending first. Every move can be undone from the toast for a few seconds.
 */
export function useBoardMove(apps: Application[]) {
  const [toast, setToast] = useState<Toast | null>(null);
  const [ending, setEnding] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const commit = useCallback((app: Application, status: Status) => {
    if (app.status === status) return;
    apply(setStatus(app.id, status, status === 'rejected-after-interview' ? lastRound(app) : ''));
    setToast({ text: `${app.company} moved to ${STATUS[status].label}`, undo: () => (apply(restoreApp(app)), setToast(null)) });
  }, []);

  const move = (appId: string, columnId: string) => {
    const app = apps.find((a) => a.id === appId);
    const col = COLUMNS.find((c) => c.id === columnId);
    if (!app || !col || col.statuses.includes(app.status)) return;
    if (col.id === 'closed') return setEnding(app.id);
    commit(app, col.statuses[0]);
  };

  /** Alt + arrow on a focused card: one column left or right. */
  const step = (appId: string, by: -1 | 1) => {
    const app = apps.find((a) => a.id === appId);
    if (!app) return;
    const at = COLUMNS.findIndex((c) => c.statuses.includes(app.status));
    const next = COLUMNS[at + by];
    if (next) move(appId, next.id);
  };

  const end = (status: Status | null) => {
    const app = apps.find((a) => a.id === ending);
    setEnding(null);
    if (app && status) commit(app, status);
  };

  return { toast, dismiss: () => setToast(null), endingFor: apps.find((a) => a.id === ending), move, step, end };
}
