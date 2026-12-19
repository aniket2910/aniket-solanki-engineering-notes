import { useCallback, useState } from 'react';
import type { ProblemNote } from '@content/types.ts';
import type { SheetItem } from '../data';
import { clearDraft, logActivity, markSolved, saveDraft } from '../progress/actions';
import { useProgress } from '../progress/store';
import { runInWorker, type RunReply } from '../runner/runCode';

/** The editor's code (saved as a draft as you type) and running it against the tests. */
export function useRunner(note: ProblemNote, item: SheetItem, id: string) {
  const draft = useProgress().drafts[id];
  const [code, setCodeState] = useState(draft ?? note.starter);
  const [running, setRunning] = useState(false);
  const [reply, setReply] = useState<RunReply | null>(null);
  const tests = note.tests ?? item.judge.tests ?? [];

  const setCode = useCallback(
    (v: string) => {
      setCodeState(v);
      saveDraft(id, v);
    },
    [id],
  );

  const run = useCallback(async () => {
    setRunning(true);
    const r = await runInWorker(code, item.judge, tests);
    setReply(r);
    setRunning(false);
    logActivity('run');
    if (r.ok && r.results.every((t) => t.pass)) markSolved(id);
  }, [code, item, tests, id]);

  const reset = () => {
    setCodeState(note.starter);
    clearDraft(id);
    setReply(null);
  };

  return { code, setCode, run, running, reply, reset, testCount: tests.length };
}
