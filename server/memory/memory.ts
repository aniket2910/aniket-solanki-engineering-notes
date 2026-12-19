// I22 and I23: the local index over your records and the Read notes. Syncing embeds only what
// changed; recall finds the closest records for a question, so a paid call gets those, not everything.

import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import type { AiSettings } from '../ai/config.ts';
import type { TrackerData } from '../../src/features/tracker/model/types.ts';
import { embed } from './embed.ts';
import { noteRecords, trackerRecords, type MemKind, type MemRecord } from './records.ts';
import { fileVectors, type Hit, type VectorStore } from './vectors.ts';

export interface Memory {
  where(): Promise<string>;
  status(): Promise<{ where: string; counts: Partial<Record<MemKind, number>>; syncedAt?: string }>;
  sync(data: TrackerData): Promise<{ embedded: number; removed: number; total: number }>;
  recall(query: string, k: number, kinds?: MemKind[]): Promise<Hit[]>;
}

const hashOf = (model: string, r: MemRecord) => createHash('sha1').update(`${model}\n${r.title}\n${r.text}`).digest('hex').slice(0, 16);

/** pgvector when the tracker is in Postgres, otherwise vectors.json next to tracker.json. */
async function pickVectors(): Promise<VectorStore> {
  const url = process.env.DATABASE_URL;
  if (url) return (await import('./pgVectors.ts')).pgVectors(url);
  const custom = process.env.TRACKER_DATA_DIR;
  return fileVectors(custom ?? resolve('data'), custom ? `${custom}/vectors.json` : 'data/vectors.json');
}

export function memory(settings: () => Promise<AiSettings>, contentDir = process.env.NOTES_CONTENT_DIR ?? resolve('content'), store: () => Promise<VectorStore> = pickVectors): Memory {
  let vectors: Promise<VectorStore> | undefined;
  const get = () => (vectors ??= store().catch((err) => ((vectors = undefined), Promise.reject(err))));
  let syncedAt: string | undefined;
  let notes: Promise<MemRecord[]> | undefined;

  return {
    where: async () => (await get()).where,
    async status() {
      const v = await get();
      return { where: v.where, counts: await v.count(), syncedAt };
    },
    async sync(data) {
      const s = await settings();
      const v = await get();
      const records = [...trackerRecords(data), ...(await (notes ??= noteRecords(contentDir)))];
      const have = await v.hashes();
      const changed = records.map((r) => ({ r, hash: hashOf(s.embedModel, r) })).filter((x) => have.get(x.r.id) !== x.hash);
      if (changed.length) {
        const vecs = await embed(s, changed.map((x) => `${x.r.title}\n${x.r.text}`));
        await v.put(changed.map((x, i) => ({ ...x.r, hash: x.hash, vector: vecs[i] })));
      }
      const keep = new Set(records.map((r) => r.id));
      const gone = [...have.keys()].filter((id) => !keep.has(id));
      await v.remove(gone);
      syncedAt = new Date().toISOString();
      return { embedded: changed.length, removed: gone.length, total: records.length };
    },
    async recall(query, k, kinds) {
      const [q] = await embed(await settings(), [query]);
      return (await get()).search(q, k, kinds);
    },
  };
}
