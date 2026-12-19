import { useMemo, useState } from 'react';
import { Note, Stat } from '../parts';
import { decisions, estimate, humanBytes, humanNumber, type EstimateInput } from './estimate';

const FIELDS: { key: keyof EstimateInput; label: string; step: number }[] = [
  { key: 'dau', label: 'Daily active users', step: 1_000_000 },
  { key: 'writesPerUser', label: 'Writes per user per day', step: 1 },
  { key: 'readsPerWrite', label: 'Reads per write', step: 1 },
  { key: 'sizeKb', label: 'Size per write (KB)', step: 0.5 },
  { key: 'retentionYears', label: 'Retention (years)', step: 1 },
  { key: 'peakFactor', label: 'Peak ÷ average', step: 0.5 },
];

export function EstimationWidget() {
  const [input, setInput] = useState<EstimateInput>({ dau: 10_000_000, writesPerUser: 2, readsPerWrite: 20, sizeKb: 1, retentionYears: 5, peakFactor: 3 });
  const r = useMemo(() => estimate(input), [input]);

  return (
    <div>
      <div className="w-grid-2 estimation__inputs">
        {FIELDS.map((f) => (
          <label key={f.key} className="w-field">
            {f.label}
            <input
              type="number"
              min={0}
              step={f.step}
              value={input[f.key]}
              onChange={(e) => setInput((s) => ({ ...s, [f.key]: Math.max(0, Number(e.target.value)) }))}
            />
          </label>
        ))}
      </div>
      <div className="w-stats">
        <Stat label="Write QPS" value={humanNumber(r.writeQps)} hint={`peak ${humanNumber(r.writePeak)}`} />
        <Stat label="Read QPS" value={humanNumber(r.readQps)} hint={`peak ${humanNumber(r.readPeak)}`} />
        <Stat label="New data / day" value={humanBytes(r.storagePerDay)} />
        <Stat label="Total storage" value={humanBytes(r.storageTotal)} hint="incl. 3× replication" />
        <Stat label="Peak egress" value={`${humanBytes(r.egress)}/s`} />
      </div>
      <Note tone="good">
        <strong>What this means for the design</strong>
      </Note>
      <ul className="bullets estimation__decisions">
        {decisions(r).map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ul>
      <p className="muted estimation__formula">QPS = DAU × actions ÷ 86,400 (≈10⁵). Storage = writes/day × size × days × replicas.</p>
    </div>
  );
}
