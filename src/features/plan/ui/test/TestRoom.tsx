import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { Segmented } from '../../../../design-system/Segmented';
import { useInterval } from '../../../../shared/hooks/useInterval';
import { cx } from '../../../../shared/lib/cx';
import { findItem, notes, practiceSite } from '../../../dsa/data';
import { UnderstandSection } from '../../../dsa/problem/UnderstandSection';
import { markSolved } from '../../../dsa/progress/actions';
import { today } from '../../../dsa/progress/dates';
import { finishTest, solve } from '../../model/testResult';
import type { DsaTest } from '../../model/testTypes';
import type { PlanItem } from '../../model/types';
import { changePlan } from '../../store';
import { TestEditor } from './TestEditor';
import { TestQuestions } from './TestQuestions';

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
export const slugOf = (id: string) => id.replace(/^dsa:/, '');

/** The running test: one problem at a time, the clock, and nothing that gives the topic away. */
export function TestRoom({ t, byId }: { t: DsaTest; byId: Map<string, PlanItem> }) {
  const [open, setOpen] = useState(t.problems.find((p) => !p.result)?.id ?? t.problems[0].id);
  const [now, setNow] = useState(() => Date.now());
  const [asking, setAsking] = useState(false);
  useInterval(() => setNow(Date.now()), 1000);
  const left = t.minutes * 60 - Math.max(0, Math.floor((now - t.startedAt) / 1000));
  const tabs = [
    ...t.problems.map((p, i) => ({ value: p.id, label: `Problem ${i + 1}${p.result ? ' ✓' : ''}` })),
    ...(t.questions.length ? [{ value: 'questions', label: `Questions ${t.questions.filter((q) => q.rated).length}/${t.questions.length}` }] : []),
  ];
  const problem = t.problems.find((p) => p.id === open);
  const note = problem && notes[slugOf(problem.id)];
  const item = problem && findItem(slugOf(problem.id));
  const unsolved = t.problems.filter((p) => !p.result).length;
  const finish = () => (changePlan(finishTest(t.id, Date.now(), today())), window.scrollTo(0, 0));
  const pass = (where: 'app' | 'outside') => problem && changePlan(solve(t.id, problem.id, where, Date.now()));

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Segmented id="test" label="Problems" value={open} options={tabs} onChange={setOpen} />
        <div className="flex items-center gap-3">
          <span aria-label="Time" className={cx('text-lg font-semibold tabular-nums', left < 0 ? 'text-danger' : 'text-ink')}>{left < 0 ? `${clock(-left)} over` : clock(left)}</span>
          <Button onClick={() => (unsolved ? setAsking(true) : finish())}>Finish</Button>
        </div>
      </header>
      {asking && unsolved > 0 && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-m bg-note px-4 py-3 text-sm text-note-ink">
          <p>{unsolved} not solved yet. {left > 0 ? 'You still have time.' : 'You can keep going past the time.'} The review opens when you finish.</p>
          <div className="flex gap-2">
            <Button small onClick={() => setAsking(false)}>Keep trying</Button>
            <Button small variant="danger" onClick={finish}>Finish now</Button>
          </div>
        </div>
      )}
      {open === 'questions' && <TestQuestions t={t} byId={byId} />}
      {problem && note && item && (
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-3xl font-semibold text-ink">{item.title}</h1>
              {problem.result && <span className="inline-flex items-center gap-1 text-sm font-medium text-accent"><Icon name="check" size={15} />Solved in {clock(problem.seconds ?? 0)}</span>}
            </div>
            <UnderstandSection key={problem.id} note={note} />
          </div>
          <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-[calc(var(--header-h)+1.75rem)]">
            <TestEditor key={problem.id} test={t.id} id={problem.id} note={note} item={item} onPass={() => pass('app')} />
            {!problem.result && (
              <p className="flex flex-wrap items-center gap-3 border-t border-line pt-4 text-sm text-ink-3">
                <a href={item.link} target="_blank" rel="noreferrer">Open on {practiceSite(item.link)}</a>
                <Button small onClick={() => (markSolved(problem.id), pass('outside'))}>I solved it there</Button>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
