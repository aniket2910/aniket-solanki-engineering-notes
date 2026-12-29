import { useState } from 'react';
import { Choice, Controls } from '../parts';
import { CRASHES, crashSteps, type CrashAt } from './crash';
import { StepPlayer } from './StepPlayer';
import { algebra, normalForms, sqlOrder } from './steps';

export const NormalFormsWidget = () => <StepPlayer steps={normalForms} />;
export const AlgebraWidget = () => <StepPlayer steps={algebra} />;
export const SqlOrderWidget = () => <StepPlayer steps={sqlOrder} />;

export function CrashWidget() {
  const [when, setWhen] = useState<CrashAt>('before');
  return (
    <div>
      <Controls>
        <Choice label="When the crash happens" value={when} options={CRASHES} onChange={setWhen} />
      </Controls>
      <StepPlayer key={when} steps={crashSteps[when]} />
    </div>
  );
}
