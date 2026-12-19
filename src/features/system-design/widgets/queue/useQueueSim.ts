import { useCallback, useState } from 'react';

const MAX_ATTEMPTS = 3;
export interface Job {
  id: number;
  attempts: number;
}
export interface Worker {
  name: string;
  job: Job | null;
  progress: number;
  broken: boolean;
}

/** A work queue with at-least-once delivery: failed jobs are retried, then dead-lettered. */
export function useQueueSim() {
  const [queue, setQueue] = useState<Job[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([
    { name: 'Worker A', job: null, progress: 0, broken: false },
    { name: 'Worker B', job: null, progress: 0, broken: false },
  ]);
  const [done, setDone] = useState(0);
  const [dlq, setDlq] = useState<Job[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const [next, setNext] = useState(1);

  const enqueue = useCallback(() => {
    setQueue((q) => [...q, { id: next, attempts: 0 }]);
    setNext((n) => n + 1);
  }, [next]);

  const toggleBroken = (i: number) => setWorkers((ws) => ws.map((w, j) => (j === i ? { ...w, broken: !w.broken } : w)));

  /** One tick: idle workers pull, busy workers progress, finished jobs ack or fail. Computed from current state. */
  const tick = useCallback(() => {
    const free = [...queue];
    const pulled = new Set<number>();
    const failed: Job[] = [];
    const lines: string[] = [];
    let acked = 0;
    const updated = workers.map((w) => {
      if (!w.job) {
        const job = free.shift();
        if (!job) return w;
        pulled.add(job.id);
        return { ...w, job: { ...job, attempts: job.attempts + 1 }, progress: 0 };
      }
      if (w.progress < 2) return { ...w, progress: w.progress + 1 };
      if (w.broken) failed.push(w.job);
      else {
        acked += 1;
        lines.push(`✓ job ${w.job.id} acked by ${w.name}`);
      }
      return { ...w, job: null, progress: 0 };
    });
    const retry = failed.filter((j) => j.attempts < MAX_ATTEMPTS);
    const dead = failed.filter((j) => j.attempts >= MAX_ATTEMPTS);
    retry.forEach((j) => lines.push(`↻ job ${j.id} failed (attempt ${j.attempts}) — redelivered`));
    dead.forEach((j) => lines.push(`✕ job ${j.id} failed ${j.attempts}× — moved to DLQ`));

    setWorkers(updated);
    setQueue((q) => [...q.filter((j) => !pulled.has(j.id)), ...retry]);
    if (acked) setDone((d) => d + acked);
    if (dead.length) setDlq((d) => [...d, ...dead]);
    if (lines.length) setLog((l) => [...lines.reverse(), ...l].slice(0, 8));
  }, [queue, workers]);

  return { queue, workers, done, dlq, log, enqueue, tick, toggleBroken, maxAttempts: MAX_ATTEMPTS };
}
