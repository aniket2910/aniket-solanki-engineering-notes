import { Segmented } from '../../../design-system/Segmented';
import { setMode, useMode, type Mode } from '../mode';

const OPTIONS: { value: Mode; label: string }[] = [
  { value: 'practice', label: 'Practice' },
  { value: 'revise', label: 'Revise' },
];

/** Practice hides answers until revealed; Revise opens everything. */
export function ModeSwitch() {
  return <Segmented id="dsa-mode" label="Mode" value={useMode()} options={OPTIONS} onChange={setMode} />;
}
