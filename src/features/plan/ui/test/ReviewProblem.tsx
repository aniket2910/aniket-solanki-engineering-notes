import { useState } from 'react';
import { Badge } from '../../../../design-system/Badge';
import { Button } from '../../../../design-system/Button';
import { Field, TextArea } from '../../../../design-system/form/Field';
import { cx } from '../../../../shared/lib/cx';
import { findItem, notes } from '../../../dsa/data';
import { HintsSection } from '../../../dsa/problem/HintsSection';
import { SolutionSection } from '../../../dsa/problem/SolutionSection';
import { UnderstandSection } from '../../../dsa/problem/UnderstandSection';
import { rate } from '../../../dsa/progress/actions';
import { today } from '../../../dsa/progress/dates';
import { editProblem, solveLate } from '../../model/testResult';
import type { DsaTest, TestProblem } from '../../model/testTypes';
import { changePlan } from '../../store';
import { LevelButtons } from '../LevelButtons';
import { TestEditor } from './TestEditor';
import { slugOf } from './TestRoom';
import { STUCK, stuckOf } from './words';

type Props = { t: DsaTest; p: TestProblem; topic: string };

/** One problem after the test: where it stopped you, then a direction, then hints, and the answer last. */
export function ReviewProblem({ t, p, topic }: Props) {
  const [answer, setAnswer] = useState(false);
  const [tried, setTried] = useState(p.tried ?? '');
  const note = notes[slugOf(p.id)];
  const item = findItem(slugOf(p.id));
  if (!note || !item) return null;
  const unlocked = p.result === 'solved' || !!p.stuck;
  const sameDay = t.finishedOn === today();
  const save = (patch: Partial<TestProblem>) => changePlan(editProblem(t.id, p.id, patch));

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <Badge>{topic}</Badge>
          {p.role === 'next' && <Badge tone="info">Topic ahead</Badge>}
          <Badge tone={p.result === 'solved' ? 'accent' : p.result ? 'warn' : 'danger'}>{p.result === 'solved' ? 'Solved' : p.result ? 'Solved later' : 'Not solved'}</Badge>
        </div>
        <h2 className="text-3xl font-semibold text-ink">{item.title}</h2>
      </header>
      {p.result !== 'solved' && (
        <section className="flex flex-col gap-4">
          <h3 className="font-semibold text-ink">Where did you get stuck?</h3>
          <div role="group" aria-label="Where did you get stuck?" className="flex flex-wrap gap-2">
            {STUCK.map((s) => (
              <button key={s.id} type="button" aria-pressed={p.stuck === s.id} onClick={() => save({ stuck: s.id })} className={cx('cursor-pointer rounded-full border px-4 py-2 text-sm transition-colors hover:border-line-strong', p.stuck === s.id ? 'border-accent text-accent' : 'border-line text-ink')}>
                {s.label}
              </button>
            ))}
          </div>
          {p.stuck && <p className="rounded-m bg-accent-soft px-4 py-3 text-sm text-ink">{stuckOf(p.stuck).direction}</p>}
          <Field label="What did you try?" hint="One or two lines, for the next time you see it.">
            <TextArea value={tried} onChange={(e) => setTried(e.target.value)} onBlur={() => tried !== (p.tried ?? '') && save({ tried })} />
          </Field>
        </section>
      )}
      {unlocked ? (
        <>
          <details className="group">
            <summary className="cursor-pointer text-sm font-medium text-accent">Read the problem again</summary>
            <UnderstandSection note={note} />
          </details>
          {p.result !== 'solved' && <HintsSection hints={note.hints} revise={false} />}
          <section className="flex flex-col gap-3">
            <h3 className="font-semibold text-ink">{p.result ? 'Your code' : 'Try it again'}</h3>
            {!p.result && sameDay && <p className="text-sm text-ink-3">Solve it today and it counts as solved later.</p>}
            <TestEditor test={t.id} id={p.id} note={note} item={item} onPass={() => changePlan(solveLate(t.id, p.id, 'app', today()))} />
          </section>
          {answer ? <SolutionSection note={note} /> : <Button className="self-start" onClick={() => setAnswer(true)}>Show the solutions</Button>}
          <section className="flex flex-col gap-3 border-t border-line pt-6">
            <h3 className="font-semibold text-ink">{p.rated ? 'Your level is saved' : 'How well do you know it now?'}</h3>
            <LevelButtons
              label="How well do you know it now?"
              value={p.rated}
              onPick={(r) => {
                if (p.rated) return;
                rate(p.id, r);
                save({ rated: r });
              }}
            />
          </section>
        </>
      ) : (
        <p className="text-sm text-ink-3">Pick one to open the hints and the solutions.</p>
      )}
    </article>
  );
}
