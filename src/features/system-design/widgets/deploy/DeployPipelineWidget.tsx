import { useState } from 'react';
import { Button } from '@/features/system-design/ui/Button';
import { useInterval } from '@/shared/hooks/useInterval';
import { cx } from '@/shared/lib/cx';
import { Controls } from '../parts';
import { STAGES, STEPS } from './steps';
import './deploy.css';

const POD_LABEL = { v1: 'v1', 'v2-pull': 'pulling', 'v2-ready': 'v2', 'v1-stop': 'stopping' };

export function DeployPipelineWidget() {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  useInterval(() => setI((n) => (n >= STEPS.length - 1 ? (setPlaying(false), n) : n + 1)), playing ? 2600 : null);
  const step = STEPS[i];

  return (
    <div>
      <Controls>
        <Button variant="primary" icon={playing ? 'pause' : 'play'} onClick={() => (i >= STEPS.length - 1 && setI(0), setPlaying((p) => !p))}>
          {playing ? 'Pause' : 'Play'}
        </Button>
        <Button icon="chevronLeft" onClick={() => setI((n) => Math.max(0, n - 1))} disabled={i === 0}>Back</Button>
        <Button icon="chevronRight" onClick={() => setI((n) => Math.min(STEPS.length - 1, n + 1))} disabled={i === STEPS.length - 1}>Next</Button>
        <span className="muted">Step {i + 1} of {STEPS.length}</span>
      </Controls>

      <ol className="deploy__stages" aria-label="Pipeline stages">
        {STAGES.map((s, n) => (
          <li key={s} className={cx(n < step.stage && 'is-done', n === step.stage && 'is-active')}>{s}</li>
        ))}
      </ol>

      <div className="deploy__world">
        <div className="w-box deploy__registry">
          <div className="w-label">Private registry</div>
          <code>{step.registry ?? '—'}</code>
        </div>
        <div className="w-box deploy__cluster">
          <div className="w-label">Kubernetes Deployment · Service routes only to ready pods</div>
          <div className="deploy__pods">
            {step.pods.map((p, n) => (
              <span key={`${n}-${p}`} className={cx('deploy__pod', `is-${p}`)}>{POD_LABEL[p]}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="deploy__caption">
        <span className="deploy__actor">{step.actor}</span>
        <strong>{step.title}</strong>
        <p>{step.text.split('`').map((part, n) => (n % 2 ? <code key={n}>{part}</code> : part))}</p>
      </div>
    </div>
  );
}
