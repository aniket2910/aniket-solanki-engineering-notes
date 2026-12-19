// I22: embeddings come from a local Ollama model, so your records never leave this machine to be indexed.

import type { AiSettings } from '../ai/config.ts';
import { AiError } from '../ai/provider.ts';

const BATCH = 32;

/** One vector per text, in order. */
export async function embed(s: AiSettings, texts: string[]): Promise<number[][]> {
  if (!s.embedModel) throw new AiError('Set a local embedding model (for example nomic-embed-text) in Settings first.');
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH) {
    let res: Response;
    try {
      res = await fetch(`${s.ollamaUrl}/api/embed`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: s.embedModel, input: texts.slice(i, i + BATCH) }), signal: AbortSignal.timeout(120_000) });
    } catch {
      throw new AiError(`Ollama did not answer at ${s.ollamaUrl}. Is it running?`);
    }
    if (!res.ok) throw new AiError(`Ollama could not embed with ${s.embedModel} (${res.status}). Pull it first: ollama pull ${s.embedModel}`);
    const data = (await res.json()) as { embeddings?: unknown };
    if (!Array.isArray(data.embeddings)) throw new AiError('Ollama returned no embeddings.');
    out.push(...(data.embeddings as number[][]));
  }
  return out;
}
