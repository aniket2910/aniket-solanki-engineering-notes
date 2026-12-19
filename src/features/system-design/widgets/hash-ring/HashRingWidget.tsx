import { useMemo, useState } from 'react';
import { Button } from '@/features/system-design/ui/Button';
import { Choice, Controls, Note, Stat } from '../parts';
import { assign, KEYS, moved, position, ringPoints } from './ring';
import { DOT, Meter, type MeterTone } from '@/design-system/Meter';
import { cx } from '@/shared/lib/cx';

const NAMES = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'];
const R = 110;
const at = (p: number, r = R) => ({ x: 140 + r * Math.sin(p * 2 * Math.PI), y: 140 - r * Math.cos(p * 2 * Math.PI) });
const toneOf = (s: string) => `viz-${(NAMES.indexOf(s) % 5) + 1}` as MeterTone;
const colorOf = (s: string) => `var(--${toneOf(s)})`;

export function HashRingWidget() {
  const [count, setCount] = useState(3);
  const [vnodes, setVnodes] = useState('1');
  const [delta, setDelta] = useState<{ ring: number; mod: number } | null>(null);
  const servers = NAMES.slice(0, count);
  const points = useMemo(() => ringPoints(NAMES.slice(0, count), Number(vnodes)), [count, vnodes]);
  const { ring, mod } = useMemo(() => assign(NAMES.slice(0, count), Number(vnodes)), [count, vnodes]);

  /** Compare ownership before and after the change — the whole point of the demo. */
  const change = (next: number) => {
    const after = assign(NAMES.slice(0, next), Number(vnodes));
    setDelta({ ring: moved(ring, after.ring), mod: moved(mod, after.mod) });
    setCount(next);
  };
  const changeVnodes = (v: string) => {
    setVnodes(v);
    setDelta(null);
  };

  const load = servers.map((s) => KEYS.filter((k) => ring[k] === s).length);
  return (
    <div>
      <Controls>
        <Button onClick={() => change(Math.min(6, count + 1))} disabled={count >= 6}>Add server</Button>
        <Button onClick={() => change(Math.max(2, count - 1))} disabled={count <= 2}>Remove server</Button>
        <Choice label="Virtual nodes" value={vnodes} options={[{ id: '1', label: '1 point each' }, { id: '8', label: '8 virtual nodes' }]} onChange={changeVnodes} />
      </Controls>
      <div className="hash-ring">
        <svg viewBox="0 0 280 280" className="ring__svg" role="img" aria-label="Hash ring">
          <circle cx="140" cy="140" r={R} fill="none" stroke="var(--line-strong)" strokeWidth="2" />
          {KEYS.map((k) => {
            const p = at(position(k), R - 14);
            return <circle key={k} cx={p.x} cy={p.y} r="4" fill={colorOf(ring[k])} />;
          })}
          {points.map((pt, i) => {
            const p = at(pt.pos, R + 2);
            return <rect key={i} x={p.x - 6} y={p.y - 6} width="12" height="12" rx="3" fill={colorOf(pt.server)} stroke="var(--surface)" strokeWidth="2" />;
          })}
        </svg>
        <div className="ring__side">
          <div className="w-stats">
            <Stat label="Keys moved (ring)" value={delta ? `${delta.ring}/24` : '—'} />
            <Stat label="Keys moved (hash % N)" value={delta ? `${delta.mod}/24` : '—'} />
          </div>
          <div className="w-label ring__label">Keys per server</div>
          {servers.map((s, i) => (
            <div key={s} className="ring__row">
              <span className="ring__name">
                <span className={cx('ring__dot', DOT[toneOf(s)])} /> {s}
              </span>
              <Meter value={load[i]} max={24} label={`${load[i]} keys on ${s}`} tone={toneOf(s)} />
              <span className="muted">{load[i]}</span>
            </div>
          ))}
        </div>
      </div>
      <Note>
        Squares are servers, dots are keys (coloured by owner). On the ring, a change only moves keys next to the added or
        removed server (~K/N). With <code>hash % N</code> most keys move. Virtual nodes even out the load.
      </Note>
    </div>
  );
}
