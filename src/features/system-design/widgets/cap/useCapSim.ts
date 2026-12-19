import { useState } from 'react';

export type Mode = 'CP' | 'AP';
type Values = { A: number; B: number; C: number };

/** Three replicas; a partition can isolate C from A and B (the majority side). */
export function useCapSim() {
  const [mode, setMode] = useState<Mode>('CP');
  const [partitioned, setPartitioned] = useState(false);
  const [values, setValues] = useState<Values>({ A: 1, B: 1, C: 1 });
  const [log, setLog] = useState<{ text: string; ok: boolean }[]>([]);
  const say = (text: string, ok = true) => setLog((l) => [{ text, ok }, ...l].slice(0, 6));
  const latest = Math.max(values.A, values.B, values.C);

  const writeMajority = () => {
    const v = latest + 1;
    if (!partitioned) {
      setValues({ A: v, B: v, C: v });
      return say(`write x=${v} via A → replicated to A, B, C`);
    }
    setValues((s) => ({ ...s, A: v, B: v }));
    say(`write x=${v} via A → acked by A, B (2 of 3 = majority). C is cut off.`);
  };

  const writeMinority = () => {
    const v = latest + 1;
    if (!partitioned) {
      setValues({ A: v, B: v, C: v });
      return say(`write x=${v} via C → replicated everywhere`);
    }
    if (mode === 'CP') return say('write via C rejected — C cannot reach a quorum (unavailable, but never wrong)', false);
    setValues((s) => ({ ...s, C: v }));
    say(`write x=${v} via C accepted locally — sides now disagree (conflict to resolve later)`, false);
  };

  const readC = () => {
    if (!partitioned) return say(`read from C → x=${values.C} (latest)`);
    if (mode === 'CP') return say('read from C → error: no quorum, refusing to return possibly-stale data', false);
    say(`read from C → x=${values.C}${values.C < Math.max(values.A, values.B) ? ' (stale!)' : ''} — available, maybe not consistent`, values.C >= values.A);
  };

  const togglePartition = () => {
    if (partitioned) {
      setValues({ A: latest, B: latest, C: latest });
      say(`network healed → replicas converge on x=${latest}${mode === 'AP' ? ' (last-write-wins)' : ''}`);
    } else say('network partition: C can no longer talk to A and B');
    setPartitioned((p) => !p);
  };

  return { mode, setMode, partitioned, values, log, writeMajority, writeMinority, readC, togglePartition };
}
