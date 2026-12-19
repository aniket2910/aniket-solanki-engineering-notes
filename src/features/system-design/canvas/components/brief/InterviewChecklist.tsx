import { useState } from 'react';
import { Meter } from '@/design-system/Meter';

const ITEMS = [
  'Clarified functional scope and what is out of scope',
  'Put numbers on scale, latency, availability and consistency',
  'Estimated QPS, storage and bandwidth where it changes a decision',
  'Sketched the API and the core entities',
  'Justified each data store',
  'Every functional requirement has a path through the diagram',
  'Went deep on the hardest part',
  'Covered bottlenecks, failure modes and scaling',
  'Mentioned monitoring and security',
];

/** What an interviewer ticks off during a round. Local state only — it's a self-check. */
export function InterviewChecklist() {
  const [done, setDone] = useState<Set<number>>(new Set());
  const toggle = (i: number) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <div className="checklist">
      <Meter value={done.size} max={ITEMS.length} label="Checklist progress" size="sm" className="mb-1" />
      {ITEMS.map((text, i) => (
        <label key={text} className="check">
          <input type="checkbox" checked={done.has(i)} onChange={() => toggle(i)} />
          {text}
        </label>
      ))}
    </div>
  );
}
