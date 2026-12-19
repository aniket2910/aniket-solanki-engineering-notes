import { useState } from 'react';
import { Button } from '@/features/system-design/ui/Button';
import { useInterval } from '@/shared/hooks/useInterval';
import { cx } from '@/shared/lib/cx';
import { Controls, Note } from '../parts';
import { LAYERS } from './layers';
import './osi.css';

/** step 0..6 = sending down through layers 7→1; 7..13 = receiving up 1→7. */
export function OsiWidget() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useInterval(() => setStep((s) => (s >= 13 ? (setPlaying(false), s) : s + 1)), playing ? 900 : null);

  const sending = step <= 6;
  const index = sending ? step : 13 - step; // row in LAYERS
  const headers = LAYERS.slice(0, index + 1).map((l) => l.header).reverse();
  const layer = LAYERS[index];

  return (
    <div>
      <Controls>
        <Button variant="primary" icon={playing ? 'pause' : 'play'} onClick={() => (step >= 13 && setStep(0), setPlaying((p) => !p))}>
          {playing ? 'Pause' : 'Play'}
        </Button>
        <Button icon="chevronLeft" onClick={() => setStep((s) => Math.max(0, s - 1))}>Back</Button>
        <Button icon="chevronRight" onClick={() => setStep((s) => Math.min(13, s + 1))}>Step</Button>
        <span className="muted">{sending ? 'Sender: encapsulating ↓' : 'Receiver: decapsulating ↑'}</span>
      </Controls>
      <div className="osi">
        <ol className="osi__stack">
          {LAYERS.map((l, i) => (
            <li key={l.n} className={cx('osi__layer', i === index && 'is-active', (sending ? i < index : i > index) && 'is-done')}>
              <span className="osi__n">L{l.n}</span>
              <span className="osi__name">{l.name}</span>
              <span className="osi__pdu">{l.pdu}</span>
            </li>
          ))}
        </ol>
        <div className="osi__detail">
          <div className="w-label">On the wire at this layer</div>
          <div className="osi__packet">
            {headers.map((h) => (
              <span key={h} className="osi__hdr">{h}</span>
            ))}
            <span className="osi__payload">GET /rides/42</span>
          </div>
          <h4 className="osi__title">
            Layer {layer.n} · {layer.name}
          </h4>
          <p>{layer.role}</p>
          <p className="muted">Examples: {layer.examples}</p>
        </div>
      </div>
      <Note>
        In interviews you mostly need <strong>L7</strong> (HTTP, API gateways, L7 load balancers), <strong>L4</strong> (TCP/UDP,
        L4 load balancers) and <strong>L3</strong> (IP, routing, VPCs).
      </Note>
    </div>
  );
}
