import { useCallback, useState } from 'react';

export const KEYS = ['rider-1', 'rider-2', 'driver-7', 'driver-9', 'trip-42'];
export const PARTITIONS = 3;
const KEEP = 9;

export interface Message {
  id: number;
  key: number;
}
interface Partition {
  log: Message[];
  offset: number;
}

const partitionFor = (key: number) => [0, 1, 2, 0, 1][key] % PARTITIONS; // stable "hash(key) % 3"

/** Tiny Kafka model: keyed producer, 3 partitions, a consumer group with committed offsets. */
export function useKafkaSim() {
  const [parts, setParts] = useState<Partition[]>(() => Array.from({ length: PARTITIONS }, () => ({ log: [], offset: 0 })));
  const [consumers, setConsumers] = useState(2);
  const [seq, setSeq] = useState(1);

  const produce = useCallback(() => {
    const key = Math.floor(Math.random() * KEYS.length);
    setSeq((n) => n + 1);
    setParts((ps) =>
      ps.map((p, i) => {
        if (i !== partitionFor(key)) return p;
        const log = [...p.log, { id: seq, key }];
        const drop = Math.max(0, log.length - KEEP);
        return { log: log.slice(drop), offset: Math.max(0, p.offset - drop) };
      }),
    );
  }, [seq]);

  /** Each active consumer reads one message from each partition it owns. */
  const consume = useCallback(() => {
    setParts((ps) => ps.map((p) => (p.offset < p.log.length ? { ...p, offset: p.offset + 1 } : p)));
  }, []);

  const ownerOf = (partition: number) => partition % consumers;
  const lag = parts.reduce((sum, p) => sum + p.log.length - p.offset, 0);

  return { parts, consumers, setConsumers, produce, consume, ownerOf, lag, partitionFor };
}
