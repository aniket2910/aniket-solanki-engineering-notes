import { useCallback, useState } from 'react';
import type { ProblemNote } from '@content/types.ts';
import type { SheetItem } from '../data';
import { clearDraft, logActivity, markSolved, saveDraft } from '../progress/actions';
import { useProgress } from '../progress/store';
import { runInWorker, type RunReply } from '../runner/runCode';

interface Options {
  /** Where the code is kept. A timed test uses its own, so an old solution never shows up in it. */
  draftId?: string;
  onPass?: () => void;
}

/** The editor's code (saved as a draft as you type) and running it against the tests. */
export function useRunner(note: ProblemNote, item: SheetItem, id: string, { draftId = id, onPass }: Options = {}) {
  const draft = useProgress().drafts[draftId];
  const [code, setCodeState] = useState(draft ?? note.starter);
  const [running, setRunning] = useState(false);
  const [reply, setReply] = useState<RunReply | null>(null);
  const tests = note.tests ?? item.judge.tests ?? [];

  const setCode = useCallback(
    (v: string) => {
      setCodeState(v);
      saveDraft(draftId, v);
    },
    [draftId],
  );

  const run = useCallback(async () => {
    setRunning(true);
    const r = await runInWorker(code, item.judge, tests);
    setReply(r);
    setRunning(false);
    logActivity('run');
    if (!r.ok || !r.results.every((t) => t.pass)) return;
    markSolved(id);
    onPass?.();
  }, [code, item, tests, id, onPass]);

  const reset = () => {
    setCodeState(note.starter);
    clearDraft(draftId);
    setReply(null);
  };

  return { code, setCode, run, running, reply, reset, testCount: tests.length };
}
