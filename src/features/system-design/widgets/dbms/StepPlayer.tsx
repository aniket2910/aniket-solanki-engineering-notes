import { useState } from 'react';
import { Button } from '@/features/system-design/ui/Button';
import { cx } from '@/shared/lib/cx';
import { Note } from '../parts';
import type { Step } from './data';
import { Tables } from './DataTable';
import './dbms.css';

/** Moves through a list of steps, each with its tables and one explanation. */
export function StepPlayer({ steps }: { steps: Step[] }) {
  const [at, setAt] = useState(0);
  const step = steps[at];
  return (
    <div>
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={s.title}>
            <button type="button" aria-current={i === at ? 'step' : undefined} className={cx('steps__item', i === at && 'is-on', i < at && 'is-done')} onClick={() => setAt(i)}>
              {s.title}
            </button>
          </li>
        ))}
      </ol>
      {step.code && <pre className="w-code steps__code">{step.code}</pre>}
      <Tables tables={step.tables} />
      <div aria-live="polite">
        <Note tone={step.tone}>{step.text}</Note>
      </div>
      <div className="steps__nav">
        <Button disabled={at === 0} onClick={() => setAt(at - 1)}>
          Back
        </Button>
        <Button variant="primary" disabled={at === steps.length - 1} onClick={() => setAt(at + 1)}>
          Next step
        </Button>
      </div>
    </div>
  );
}
