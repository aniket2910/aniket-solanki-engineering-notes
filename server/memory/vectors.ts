// I22: what an embeddings store answers. The app's store is pgvector, next to the tracker
// (pgVectors.ts); tests use an in-memory one (memoryVectors below).

import type { MemKind } from './records.ts';

export interface Stored {
  id: string;
  kind: MemKind;
  title: string;
  link: string;
  text: string;
  /** Changes when the text or the embedding model changes, so only those get embedded again. */
  hash: string;
  vector: number[];
}

export type Hit = Omit<Stored, 'vector' | 'hash'> & { score: number };

export interface VectorStore {
  readonly where: string;
  hashes(): Promise<Map<string, string>>;
  put(items: Stored[]): Promise<void>;
  remove(ids: string[]): Promise<void>;
  search(vector: number[], k: number, kinds?: MemKind[]): Promise<Hit[]>;
  count(): Promise<Partial<Record<MemKind, number>>>;
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/** Everything in memory, gone when the process ends. For tests only: the app uses pgvector. */
export function memoryVectors(label = 'memory'): VectorStore {
  const m = new Map<string, Stored>();
  return {
    where: label,
    hashes: async () => new Map([...m.values()].map((x) => [x.id, x.hash])),
    async put(items) {
      for (const x of items) m.set(x.id, x);
    },
    async remove(ids) {
      ids.forEach((id) => m.delete(id));
    },
    async search(vector, k, kinds) {
      return [...m.values()]
        .filter((x) => !kinds || kinds.includes(x.kind))
        .map(({ vector: v, hash: _h, ...rest }) => ({ ...rest, score: cosine(vector, v) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, k);
    },
    async count() {
      const out: Partial<Record<MemKind, number>> = {};
      for (const x of m.values()) out[x.kind] = (out[x.kind] ?? 0) + 1;
      return out;
    },
  };
}
