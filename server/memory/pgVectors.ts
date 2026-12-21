// I22: the embeddings in Postgres with pgvector, next to the tracker document. The column has no
// fixed size, so changing the embedding model needs no migration (exact search, which is plenty
// for a personal index of a few thousand rows).

import type pg from 'pg';
import { databaseUrl, describe, pool as sharedPool } from '../db.ts';
import type { MemKind } from './records.ts';
import type { VectorStore } from './vectors.ts';

const SCHEMA = `
  create extension if not exists vector;
  create table if not exists memory_vectors (
    id text primary key,
    kind text not null,
    title text not null,
    link text not null,
    text text not null,
    hash text not null,
    embedding vector not null
  )`;

const literal = (v: number[]) => `[${v.join(',')}]`;

export async function pgVectors(): Promise<VectorStore> {
  const pool: pg.Pool = sharedPool();
  try {
    await pool.query(SCHEMA);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'error';
    if (/extension|vector/i.test(msg)) throw new Error(`pgvector is not available in this database (${msg}). Use the pgvector/pgvector image (docker-compose.yml does).`);
    throw err;
  }
  return {
    where: describe(databaseUrl()).replace(/^Postgres/, 'pgvector'),
    async hashes() {
      const { rows } = await pool.query<{ id: string; hash: string }>('select id, hash from memory_vectors');
      return new Map(rows.map((r) => [r.id, r.hash]));
    },
    async put(items) {
      for (const x of items)
        await pool.query(
          `insert into memory_vectors (id, kind, title, link, text, hash, embedding) values ($1, $2, $3, $4, $5, $6, $7::vector)
           on conflict (id) do update set kind = excluded.kind, title = excluded.title, link = excluded.link, text = excluded.text, hash = excluded.hash, embedding = excluded.embedding`,
          [x.id, x.kind, x.title, x.link, x.text, x.hash, literal(x.vector)],
        );
    },
    async remove(ids) {
      if (ids.length) await pool.query('delete from memory_vectors where id = any($1)', [ids]);
    },
    async search(vector, k, kinds) {
      const { rows } = await pool.query<{ id: string; kind: MemKind; title: string; link: string; text: string; score: number }>(
        `select id, kind, title, link, text, 1 - (embedding <=> $1::vector) as score from memory_vectors
         where ($3::text[] is null or kind = any($3)) and vector_dims(embedding) = vector_dims($1::vector)
         order by embedding <=> $1::vector limit $2`,
        [literal(vector), k, kinds ?? null],
      );
      return rows.map((r) => ({ ...r, score: Number(r.score) }));
    },
    async count() {
      const { rows } = await pool.query<{ kind: MemKind; n: string }>('select kind, count(*) as n from memory_vectors group by kind');
      return Object.fromEntries(rows.map((r) => [r.kind, Number(r.n)]));
    },
  };
}
