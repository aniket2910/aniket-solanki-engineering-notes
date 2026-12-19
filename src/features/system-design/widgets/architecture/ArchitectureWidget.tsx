import { useState } from 'react';
import { cx } from '@/shared/lib/cx';
import { Choice, Controls, Note } from '../parts';
import { MODULES, SCENARIOS, stateOf, type Style } from './scenarios';
import './architecture.css';

const LABEL = { normal: '', redeploy: 'redeploying', down: 'down', degraded: 'over the network', scaled: 'scaled ×10' };

export function ArchitectureWidget() {
  const [style, setStyle] = useState<Style>('monolith');
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id);
  const scenario = SCENARIOS.find((s) => s.id === scenarioId)!;
  const outcome = scenario.outcome[style];

  return (
    <div>
      <Controls>
        <Choice<Style> label="Architecture" value={style} options={[{ id: 'monolith', label: 'Modular monolith' }, { id: 'micro', label: 'Microservices' }]} onChange={setStyle} />
      </Controls>
      <Controls>
        {SCENARIOS.map((s) => (
          <button key={s.id} type="button" className={cx('chip', s.id === scenarioId && 'chip--strong')} onClick={() => setScenarioId(s.id)}>
            {s.label}
          </button>
        ))}
      </Controls>
      <div className={cx('arch', style === 'monolith' && 'arch--mono')}>
        {MODULES.map((m) => {
          const st = stateOf(outcome, m);
          return (
            <div key={m} className={cx('arch__mod', `is-${st}`)}>
              <strong>{m}</strong>
              <span>{LABEL[st]}</span>
              {style === 'micro' && <em className="arch__db">own DB</em>}
            </div>
          );
        })}
        {style === 'monolith' && <div className="arch__shared">one deployable · one database</div>}
      </div>
      <Note tone={stateOf(outcome, 'Users') === 'down' ? 'bad' : undefined}>{outcome.text}</Note>
    </div>
  );
}
