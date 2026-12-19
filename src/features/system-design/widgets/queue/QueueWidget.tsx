import { useState } from 'react';
import { Button } from '@/features/system-design/ui/Button';
import { useInterval } from '@/shared/hooks/useInterval';
import { cx } from '@/shared/lib/cx';
import { Controls, Note } from '../parts';
import { useQueueSim } from './useQueueSim';
import './queue.css';
import { Meter } from '@/design-system/Meter';

export function QueueWidget() {
  const sim = useQueueSim();
  const [running, setRunning] = useState(false);
  useInterval(() => {
    if (Math.random() > 0.45) sim.enqueue();
    sim.tick();
  }, running ? 650 : null);

  return (
    <div>
      <Controls>
        <Button variant="primary" icon={running ? 'pause' : 'play'} onClick={() => setRunning((r) => !r)}>
          {running ? 'Pause' : 'Run'}
        </Button>
        <Button onClick={sim.enqueue}>Enqueue job</Button>
        <Button onClick={sim.tick}>Step</Button>
      </Controls>

      <div className="w-grid-2">
        <div>
          <div className="w-label">Queue ({sim.queue.length})</div>
          <div className="w-box queue__lane">
            {sim.queue.map((j) => (
              <span key={`${j.id}-${j.attempts}`} className={cx('w-msg', j.attempts ? 'k1' : 'k2')} title={`attempts: ${j.attempts}`}>
                {j.id}
              </span>
            ))}
          </div>
          <div className="w-label queue__spaced">Dead-letter queue ({sim.dlq.length})</div>
          <div className="w-box queue__lane">
            {sim.dlq.map((j) => (
              <span key={j.id} className="w-msg k3">{j.id}</span>
            ))}
          </div>
        </div>
        <div className="queue__workers">
          {sim.workers.map((w, i) => (
            <div key={w.name} className={cx('w-box', w.broken && 'w-box--down', w.job && !w.broken && 'w-box--hot')}>
              <div className="queue__worker-head">
                <strong>{w.name}</strong>
                <Button variant="ghost" onClick={() => sim.toggleBroken(i)}>{w.broken ? 'Repair' : 'Break'}</Button>
              </div>
              <div className="muted">{w.job ? `processing job ${w.job.id} (attempt ${w.job.attempts})` : 'idle — polling'}</div>
              <Meter value={w.progress} max={2} label="Job progress" className="mt-1.5" />
            </div>
          ))}
          <div className="muted">Acknowledged: {sim.done}</div>
        </div>
      </div>
      <ul className="w-log">{sim.log.map((l, i) => <li key={i}>{l}</li>)}</ul>
      <Note>
        A job is deleted only after the worker <strong>acks</strong> it. If the worker dies, the message becomes visible
        again and is redelivered — so consumers must be <strong>idempotent</strong>. After {sim.maxAttempts} failed attempts
        it moves to the DLQ for inspection instead of blocking the queue forever.
      </Note>
    </div>
  );
}
