import type { ProblemNote } from '@content/types.ts';
import { Button } from '../../../../design-system/Button';
import { cx } from '../../../../shared/lib/cx';
import type { SheetItem } from '../../../dsa/data';
import { testDraft } from '../../../dsa/progress/actions';
import { CodeEditor } from '../../../dsa/workbench/CodeEditor';
import { TestResults } from '../../../dsa/workbench/TestResults';
import { useRunner } from '../../../dsa/workbench/useRunner';

type Props = { test: string; id: string; note: ProblemNote; item: SheetItem; onPass: () => void };

/** The editor of a test: a fresh start, no answer to reveal, and passing every check marks it solved. */
export function TestEditor({ test, id, note, item, onPass }: Props) {
  const r = useRunner(note, item, id, { draftId: testDraft(test, id), onPass });
  const passed = r.reply?.ok ? r.reply.results.filter((t) => t.pass).length : 0;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <CodeEditor value={r.code} onChange={r.setCode} onRun={r.run} />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={r.run} disabled={r.running}>
          {r.running ? 'Running…' : `Run ${r.testCount} checks`}
        </Button>
        <Button variant="ghost" onClick={r.reset}>Reset</Button>
        <span className="text-xs text-ink-4">⌘/Ctrl + Enter</span>
        {r.reply?.ok && (
          <span role="status" className={cx('ml-auto text-sm font-medium', passed === r.testCount ? 'text-accent' : 'text-danger')}>
            {passed}/{r.testCount} passed
          </span>
        )}
      </div>
      {r.reply && <TestResults reply={r.reply} />}
    </div>
  );
}
