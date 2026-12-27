import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../../../design-system/Icon';
import { Segmented } from '../../../../design-system/Segmented';
import { cleared, reviewed, solvedIn, timeText } from '../../model/testResult';
import { TEST_NAME } from '../../model/testSchedule';
import type { DsaTest } from '../../model/testTypes';
import { planPath } from '../../paths';
import type { Planner } from '../../usePlanner';
import { ReviewProblem } from './ReviewProblem';
import { TestQuestions } from './TestQuestions';

function verdict(t: DsaTest): string {
  if (!cleared(t)) return 'The topics you missed come first in your plan for the next week.';
  return t.problems.every((p) => p.result === 'solved') ? 'You solved everything, the topic ahead included.' : 'You solved everything from the topics you have revised. The one you missed is from a topic ahead.';
}

/** After the test: the result in one line, then each problem in turn. */
export function TestReview({ t, p }: { t: DsaTest; p: Planner }) {
  const [open, setOpen] = useState(t.problems.find((x) => !x.rated)?.id ?? t.problems[0].id);
  const problem = t.problems.find((x) => x.id === open);
  const topic = (id: string) => p.catalog.find((g) => g.id === id)?.title ?? 'DSA';
  const tabs = [
    ...t.problems.map((x, i) => ({ value: x.id, label: `Problem ${i + 1}${x.rated ? ' ✓' : ''}` })),
    ...(t.questions.length ? [{ value: 'questions', label: 'Questions' }] : []),
  ];
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-10">
      <Link to={planPath.home} className="inline-flex items-center gap-1 self-start text-sm no-underline"><Icon name="chevronLeft" size={14} />Today</Link>
      <header className="flex flex-col gap-3">
        <span className="text-xs font-semibold tracking-widest text-accent uppercase">{TEST_NAME[t.kind]} · {cleared(t) ? 'cleared' : 'review'}</span>
        <h1 className="text-4xl font-semibold text-ink">{solvedIn(t)} of {t.problems.length} solved</h1>
        <p className="text-ink-3">{timeText(t)}. {verdict(t)}</p>
        {reviewed(t) && <p className="text-sm text-accent">Review done. Each problem comes back on its own day.</p>}
      </header>
      <div>
        <Segmented id="review" label="Problems" value={open} options={tabs} onChange={setOpen} />
      </div>
      {open === 'questions' && <TestQuestions t={t} byId={p.byId} />}
      {problem && <ReviewProblem key={problem.id} t={t} p={problem} topic={topic(problem.group)} />}
    </div>
  );
}
