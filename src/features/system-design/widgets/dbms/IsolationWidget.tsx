import { useState } from 'react';
import { cx } from '@/shared/lib/cx';
import { Choice, Controls, Note } from '../parts';
import { happens, LEVELS, STORIES, storyOf, type IsoLevel, type Problem } from './isolation';
import './dbms.css';

export function IsolationWidget() {
  const [problem, setProblem] = useState<Problem>('lost');
  const [level, setLevel] = useState<IsoLevel>('rc');
  const story = storyOf(problem);
  const bad = happens(problem, level);
  return (
    <div>
      <Controls>
        <Choice label="Problem" value={problem} options={STORIES} onChange={setProblem} />
      </Controls>
      <Controls>
        <Choice label="Isolation level" value={level} options={LEVELS} onChange={setLevel} />
      </Controls>
      <div className="tl">
        <div className="tl__head">Transaction A</div>
        <div className="tl__head">Transaction B</div>
        {(bad ? story.bad : story.safe).map((m, i) => [m.a, m.b].map((text, side) => (
          <div key={`${i}-${side}`} className={cx('tl__cell', text && 'has-text', text && m.key && (bad ? 'is-bad' : 'is-good'))}>
            {text}
          </div>
        )))}
      </div>
      <div aria-live="polite">
        <Note tone={bad ? 'bad' : 'good'}>
          <strong>{bad ? 'The problem happens. ' : 'Stopped. '}</strong>
          {bad ? story.badNote : story.safeNote}
        </Note>
      </div>
    </div>
  );
}
