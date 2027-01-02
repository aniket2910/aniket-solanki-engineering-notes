import { useState } from 'react';
import type { ProblemNote } from '@content/types.ts';
import { Button } from '../../../design-system/Button';
import { Segmented } from '../../../design-system/Segmented';
import type { SheetItem } from '../data';
import { cx } from '../../../shared/lib/cx';
import { CodeEditor } from './CodeEditor';
import { TestResults } from './TestResults';
import { useRunner } from './useRunner';

type Props = { note: ProblemNote; item: SheetItem; id: string; revealed: boolean; onReveal: () => void };
type Tab = 'mine' | 'answer';

/** Write TypeScript, run it against the tests in a Web Worker, compare with the reference answer. */
export function Workbench({ note, item, id, revealed, onReveal }: Props) {
  const r = useRunner(note, item, id);
  const [tab, setTab] = useState<Tab>('mine');
  const answer = note.approaches[note.approaches.length - 1].code;
  const passed = r.reply?.ok ? r.reply.results.filter((t) => t.pass).length : 0;
  const tabs = [
    { value: 'mine' as Tab, label: 'Your code' },
    { value: 'answer' as Tab, label: revealed ? 'Answer' : 'Reveal answer' },
  ];
  const pick = (t: Tab) => {
    if (t === 'answer' && !revealed) onReveal();
    setTab(t);
  };
  const run = () => {
    setTab('mine');
    r.run();
  };

  return (
    <aside className="flex flex-col gap-4 lg:sticky lg:top-[calc(var(--header-h)+1.75rem)] lg:max-h-[calc(100vh-var(--header-h)-2.75rem)] lg:overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented id="workbench" label="Editor" value={tab} options={tabs} onChange={pick} />
        <span className="text-xs text-ink-4">TypeScript · ⌘/Ctrl + Enter to run</span>
      </div>
      {tab === 'mine' ? <CodeEditor value={r.code} onChange={r.setCode} onRun={run} /> : <CodeEditor value={answer} readOnly />}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={run} disabled={r.running}>
          {r.running ? 'Running…' : `Run ${r.testCount} tests`}
        </Button>
        {tab === 'answer' ? (
          <Button onClick={() => (r.setCode(answer), setTab('mine'))}>Load answer into editor</Button>
        ) : (
          <Button variant="ghost" onClick={r.reset}>
            Reset
          </Button>
        )}
        {r.reply?.ok && (
          <span className={cx('ml-auto text-sm font-medium', passed === r.reply.results.length ? 'text-accent' : 'text-danger')}>
            {passed}/{r.reply.results.length} passed
          </span>
        )}
      </div>
      {r.reply && <TestResults reply={r.reply} />}
    </aside>
  );
}
