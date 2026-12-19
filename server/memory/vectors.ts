// I22: where the embeddings live. A small JSON file next to the tracker file by default;
// pgvector when the tracker is in Postgres (pgVectors.ts). Both answer the same questions.

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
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

/** Everything in one file, read once and kept in memory; a few thousand records stay small and fast. */
export function fileVectors(dir: string, label = 'data/vectors.json'): VectorStore {
  const file = join(dir, 'vectors.json');
  let cache: Map<string, Stored> | undefined;
  const load = async () =>
    (cache ??= new Map(
      ((await readFile(file, 'utf8').then(JSON.parse, () => [])) as Stored[]).filter((x) => x && typeof x.id === 'string' && Array.isArray(x.vector)).map((x) => [x.id, x]),
    ));
  const save = async () => {
    await mkdir(dir, { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify([...(await load()).values()]), 'utf8');
    await rename(tmp, file);
  };
  return {
    where: label,
    hashes: async () => new Map([...(await load()).values()].map((x) => [x.id, x.hash])),
    async put(items) {
      const m = await load();
      for (const x of items) m.set(x.id, x);
      await save();
    },
    async remove(ids) {
      const m = await load();
      ids.forEach((id) => m.delete(id));
      await save();
    },
    async search(vector, k, kinds) {
      return [...(await load()).values()]
        .filter((x) => !kinds || kinds.includes(x.kind))
        .map(({ vector: v, hash: _h, ...rest }) => ({ ...rest, score: cosine(vector, v) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, k);
    },
    async count() {
      const out: Partial<Record<MemKind, number>> = {};
      for (const x of (await load()).values()) out[x.kind] = (out[x.kind] ?? 0) + 1;
      return out;
    },
  };
}
