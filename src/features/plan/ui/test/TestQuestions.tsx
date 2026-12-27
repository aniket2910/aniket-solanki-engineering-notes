import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { rate } from '../../../dsa/progress/actions';
import { Markdown } from '../../../system-design/docs/Markdown';
import { answerQuestion } from '../../model/testResult';
import type { DsaTest } from '../../model/testTypes';
import type { PlanItem } from '../../model/types';
import { changePlan } from '../../store';
import { LevelButtons } from '../LevelButtons';

/** The short questions of a unit test: answer aloud, check, then rate. The first rating counts. */
export function TestQuestions({ t, byId }: { t: DsaTest; byId: Map<string, PlanItem> }) {
  const [shown, setShown] = useState<string[]>([]);
  return (
    <ol className="flex max-w-3xl flex-col gap-4">
      {t.questions.map((q, i) => {
        const item = byId.get(q.id);
        if (!item) return null;
        return (
          <li key={q.id} className="flex flex-col gap-4 rounded-m border border-line bg-surface p-5">
            <div>
              <span className="text-xs text-ink-4">{i + 1} · {item.subtitle}</span>
              <h2 className="font-semibold text-ink">{item.title}</h2>
            </div>
            {shown.includes(q.id) || q.rated ? <Markdown>{item.answer}</Markdown> : <Button className="self-start" onClick={() => setShown([...shown, q.id])}>Check the answer</Button>}
            <LevelButtons
              small
              label={`How well did you answer question ${i + 1}?`}
              value={q.rated}
              onPick={(r) => {
                if (q.rated) return;
                rate(q.id, r);
                changePlan(answerQuestion(t.id, q.id, r));
              }}
            />
          </li>
        );
      })}
    </ol>
  );
}
