import { useId, useState } from 'react';
import { Choice, Controls, Note } from '../parts';
import { ScheduleGraph } from './ScheduleGraph';
import { conflicts, parseSchedule, safety, serialOrder, show, type Safety } from './schedule';
import './dbms.css';

const PRESETS = [
  { id: 'R1(A) R2(A) W1(A) W2(A) C1 C2', label: 'Lost update' },
  { id: 'R1(A) W1(A) R2(A) W2(A) R1(B) W1(B) C1 C2', label: 'Serializable' },
  { id: 'W1(A) R2(A) C2 C1', label: 'Not recoverable' },
  { id: 'W1(A) C1 R2(A) W2(A) C2', label: 'Strict' },
];
const SAFETY: Record<Safety, string> = {
  'not recoverable': 'A transaction read uncommitted data and committed first. If the other one fails now, there is no way to fix it.',
  recoverable: 'The reader commits after the writer. But if the writer fails, the reader must also roll back (cascading rollback).',
  cascadeless: 'Transactions read only committed data, but one can overwrite a value that is not committed yet.',
  strict: 'Nobody reads or overwrites a value until its writer has finished. Undo is simple.',
};

export function ScheduleWidget() {
  const [text, setText] = useState(PRESETS[0].id);
  const id = useId();
  const ops = parseSchedule(text);
  const order = ops && serialOrder(ops);
  const level = ops && safety(ops);
  return (
    <div>
      <Controls>
        <Choice label="Example schedules" value={text} options={PRESETS} onChange={setText} />
      </Controls>
      <label className="w-field" htmlFor={id}>
        Schedule: R = read, W = write, C = commit, for T1 to T4 and items A to Z
        <input id={id} value={text} spellCheck={false} onChange={(e) => setText(e.target.value)} />
      </label>
      {ops && level ? (
        <>
          <div className="sched">
            <ScheduleGraph ops={ops} />
            <div>
              <div className="w-label">Conflicts</div>
              <ul className="rules">
                {conflicts(ops).map((e) => (
                  <li key={e.why}>
                    T{e.from} → T{e.to}: {e.why}
                  </li>
                ))}
                {!conflicts(ops).length && <li>No conflicts</li>}
              </ul>
              <p className="sched__ops">Checked: {ops.map(show).join(' ')}</p>
            </div>
          </div>
          <Note tone={order ? 'good' : 'bad'}>{order ? `Conflict serializable. No cycle, so it is equal to running ${order.map((t) => `T${t}`).join(' → ')}.` : 'Not conflict serializable, because the graph has a cycle.'}</Note>
          <Note tone={level === 'not recoverable' ? 'bad' : undefined}>
            <strong>Recovery type: {level}. </strong>
            {SAFETY[level]}
          </Note>
        </>
      ) : (
        <Note tone="bad">I can&apos;t read this schedule. Write it like R1(A) W2(A) C1 C2, with nothing after the commit of a transaction.</Note>
      )}
    </div>
  );
}
