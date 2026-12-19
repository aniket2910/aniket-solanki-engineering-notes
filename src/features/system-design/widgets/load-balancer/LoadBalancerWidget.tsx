import { useState } from 'react';
import { Button } from '@/features/system-design/ui/Button';
import { useInterval } from '@/shared/hooks/useInterval';
import { cx } from '@/shared/lib/cx';
import { Choice, Controls, Note } from '../parts';
import { useBalancer, type Algorithm } from './useBalancer';
import { Meter } from '@/design-system/Meter';

const ALGOS: { id: Algorithm; label: string }[] = [
  { id: 'round-robin', label: 'Round robin' },
  { id: 'least-conn', label: 'Least connections' },
  { id: 'ip-hash', label: 'IP hash' },
];

const EXPLAIN: Record<Algorithm, string> = {
  'round-robin': 'Takes turns. Even request counts, but a server stuck with slow requests keeps getting new ones.',
  'least-conn': 'Sends to the server with the fewest open requests — better when request durations vary (WebSockets, uploads).',
  'ip-hash': 'Same client → same server (cache affinity, sticky sessions). Removing a server reshuffles many clients — consistent hashing fixes that.',
};

export function LoadBalancerWidget() {
  const lb = useBalancer();
  const [running, setRunning] = useState(false);
  useInterval(lb.tick, running ? 450 : null);
  const max = Math.max(1, ...lb.servers.map((s) => s.served));

  return (
    <div>
      <Controls>
        <Button variant="primary" icon={running ? 'pause' : 'play'} onClick={() => setRunning((r) => !r)}>
          {running ? 'Pause' : 'Send traffic'}
        </Button>
        <Choice label="Algorithm" value={lb.algo} options={ALGOS} onChange={lb.setAlgo} />
        <Button variant="ghost" icon="reset" onClick={lb.reset}>Reset</Button>
      </Controls>
      <div className="w-stats">
        {lb.servers.map((s, i) => (
          <div key={s.name} className={cx('w-box', s.down && 'w-box--down')}>
            <div className="lb__head">
              <strong>Server {s.name}</strong>
              <Button variant="ghost" onClick={() => lb.toggleDown(i)}>{s.down ? 'Restore' : 'Kill'}</Button>
            </div>
            <div className="muted">{s.down ? 'failed health check — removed' : `${s.active.length} open · ${s.served} served`}</div>
            <Meter value={s.served} max={max} label={`${s.served} requests served`} className="mt-2" />
          </div>
        ))}
      </div>
      <p className="lb__last">{lb.last || 'Press “Send traffic”.'}</p>
      <Note>{EXPLAIN[lb.algo]}</Note>
    </div>
  );
}
