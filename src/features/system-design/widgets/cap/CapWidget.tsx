import { Button } from '@/features/system-design/ui/Button';
import { cx } from '@/shared/lib/cx';
import { Choice, Controls, Note } from '../parts';
import { useCapSim, type Mode } from './useCapSim';
import './cap.css';

export function CapWidget() {
  const sim = useCapSim();
  return (
    <div>
      <Controls>
        <Choice<Mode> label="Choice during a partition" value={sim.mode} options={[{ id: 'CP', label: 'CP — consistency' }, { id: 'AP', label: 'AP — availability' }]} onChange={sim.setMode} />
        <Button variant={sim.partitioned ? 'primary' : 'secondary'} onClick={sim.togglePartition}>
          {sim.partitioned ? 'Heal network' : 'Cut network'}
        </Button>
      </Controls>
      <div className="cap">
        {(['A', 'B', 'C'] as const).map((n) => (
          <div key={n} className={cx('cap__node', n === 'C' && sim.partitioned && 'is-isolated')}>
            <span className="cap__name">Replica {n}</span>
            <span className="cap__value">x = {sim.values[n]}</span>
          </div>
        ))}
        {sim.partitioned && <div className="cap__cut" aria-label="partition" />}
      </div>
      <Controls>
        <Button onClick={sim.writeMajority}>Write via A</Button>
        <Button onClick={sim.writeMinority}>Write via C</Button>
        <Button onClick={sim.readC}>Read from C</Button>
      </Controls>
      <ul className="w-log">
        {sim.log.map((l, i) => (
          <li key={i} className={l.ok ? '' : 'cap__bad'}>{l.text}</li>
        ))}
      </ul>
      <Note>
        {sim.mode === 'CP'
          ? 'CP: the minority side refuses reads and writes. Users see errors, but nobody sees wrong data — right for bookings, payments, locks.'
          : 'AP: every replica keeps answering. Users may read stale data and conflicting writes must be merged later — fine for likes, carts, locations.'}
      </Note>
    </div>
  );
}
