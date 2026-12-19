import { useState } from 'react';
import { Choice, Controls, Note } from '../parts';
import { METHODS, OUTCOMES, requestText, successStatus, type Method } from './semantics';

const yes = (v: boolean) => (v ? 'yes' : 'no');

export function HttpWidget() {
  const [method, setMethod] = useState<Method>('GET');
  const [outcomeId, setOutcomeId] = useState('ok');
  const outcome = OUTCOMES.find((o) => o.id === outcomeId)!;
  const status = outcome.id === 'ok' ? successStatus(method) : outcome.status;
  const props = METHODS[method];

  return (
    <div>
      <Controls>
        <Choice<Method> label="Method" value={method} options={(Object.keys(METHODS) as Method[]).map((m) => ({ id: m, label: m }))} onChange={setMethod} />
      </Controls>
      <Controls>
        <Choice label="Outcome" value={outcomeId} options={OUTCOMES.map((o) => ({ id: o.id, label: o.label }))} onChange={setOutcomeId} />
      </Controls>
      <div className="w-grid-2">
        <div>
          <div className="w-label">Request</div>
          <pre className="w-code">{requestText(method)}</pre>
        </div>
        <div>
          <div className="w-label">Response</div>
          <pre className="w-code">{`HTTP/1.1 ${status}${outcome.id === 'limit' ? '\nRetry-After: 30' : ''}${outcome.id === 'ok' && method === 'POST' ? '\nLocation: /v1/rides/42' : ''}`}</pre>
          <div className="w-stats http__props">
            <div className="w-stat"><span className="w-stat__label">Safe</span><span className="w-stat__value">{yes(props.safe)}</span></div>
            <div className="w-stat"><span className="w-stat__label">Idempotent</span><span className="w-stat__value">{yes(props.idempotent)}</span></div>
            <div className="w-stat"><span className="w-stat__label">Cacheable</span><span className="w-stat__value">{yes(props.cacheable)}</span></div>
          </div>
        </div>
      </div>
      <Note tone={outcome.id === 'ok' ? 'good' : undefined}>{outcome.id === 'ok' ? props.use : outcome.why}</Note>
    </div>
  );
}
