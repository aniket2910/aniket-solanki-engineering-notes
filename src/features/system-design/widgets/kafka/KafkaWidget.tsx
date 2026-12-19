import { useState } from 'react';
import { Button } from '@/features/system-design/ui/Button';
import { useInterval } from '@/shared/hooks/useInterval';
import { cx } from '@/shared/lib/cx';
import { Choice, Controls, Note } from '../parts';
import { KEYS, useKafkaSim } from './useKafkaSim';
import './kafka.css';

export function KafkaWidget() {
  const sim = useKafkaSim();
  const [running, setRunning] = useState(false);
  useInterval(() => {
    sim.produce();
    if (Math.random() > 0.35) sim.consume();
  }, running ? 700 : null);

  const idle = sim.consumers > sim.parts.length;
  return (
    <div>
      <Controls>
        <Button variant="primary" icon={running ? 'pause' : 'play'} onClick={() => setRunning((r) => !r)}>
          {running ? 'Pause' : 'Run'}
        </Button>
        <Button onClick={sim.produce}>Produce one</Button>
        <Button onClick={sim.consume}>Consume</Button>
        <Choice
          label="Consumers in group"
          value={String(sim.consumers)}
          options={['1', '2', '3', '4'].map((n) => ({ id: n, label: `${n} consumer${n === '1' ? '' : 's'}` }))}
          onChange={(v) => sim.setConsumers(Number(v))}
        />
      </Controls>

      <div className="kafka">
        <div className="kafka__keys">
          <div className="w-label">Producer keys</div>
          {KEYS.map((k, i) => (
            <div key={k} className="kafka__key">
              <span className={cx('w-msg', `k${i}`)}>{k.split('-')[1]}</span> {k} → P{sim.partitionFor(i)}
            </div>
          ))}
        </div>
        <div className="kafka__parts">
          {sim.parts.map((p, i) => (
            <div key={i} className="kafka__part">
              <div className="kafka__part-head">
                <span>Partition {i}</span>
                <span className="muted">consumer {sim.ownerOf(i) + 1} · lag {p.log.length - p.offset}</span>
              </div>
              <div className="kafka__log">
                {p.log.map((m, j) => (
                  <span key={m.id} className={cx('w-msg', `k${m.key}`, j < p.offset && 'is-read')}>
                    {m.id}
                  </span>
                ))}
                {p.log.length === 0 && <span className="muted">empty</span>}
              </div>
            </div>
          ))}
        </div>
        <div className="kafka__group">
          <div className="w-label">Consumer group</div>
          {Array.from({ length: sim.consumers }, (_, c) => {
            const owned = sim.parts.map((_, i) => i).filter((i) => sim.ownerOf(i) === c);
            return (
              <div key={c} className={cx('w-box', owned.length === 0 && 'w-box--dim')}>
                Consumer {c + 1}
                <div className="muted">{owned.length ? owned.map((i) => `P${i}`).join(', ') : 'idle'}</div>
              </div>
            );
          })}
        </div>
      </div>

      {idle ? (
        <Note tone="bad">More consumers than partitions: the extra consumer sits idle. Partition count caps parallelism.</Note>
      ) : (
        <Note>
          Messages with the same key always land in the same partition, so their order is preserved. Faded messages are
          below the committed offset. Total lag: <strong>{sim.lag}</strong>.
        </Note>
      )}
    </div>
  );
}
