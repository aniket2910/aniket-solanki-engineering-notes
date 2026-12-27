import { Select } from './Select';
import type { Sizing } from './control';

const STEP = 15;
const label = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};
const TIMES = Array.from({ length: (24 * 60) / STEP }, (_, i) => `${String(Math.floor((i * STEP) / 60)).padStart(2, '0')}:${String((i * STEP) % 60).padStart(2, '0')}`);

type Props = Sizing & { value: string; onChange: (v: string) => void; optional?: boolean; disabled?: boolean; className?: string; 'aria-label'?: string };

/** A time of day, in quarter hours. A saved time that falls between them stays in the list. */
export function TimeInput({ value, onChange, optional, ...rest }: Props) {
  const times = !value || TIMES.includes(value) ? TIMES : [...TIMES, value].sort();
  return <Select value={value} onChange={onChange} placeholder="Pick a time" options={[...(optional ? [{ value: '', label: 'Not set' }] : []), ...times.map((t) => ({ value: t, label: label(t) }))]} {...rest} />;
}
