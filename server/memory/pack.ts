// I23: context packing. The records recall found are cut down to what helps with the request,
// by the local model when one is set, so the paid model reads a few lines instead of your history.

import type { AiSettings } from '../ai/config.ts';
import { chat } from '../ai/openai.ts';
import type { Hit } from './vectors.ts';

/** Roughly four characters a token: enough to compare requests, not to bill by. */
export const tokens = (text: string) => Math.ceil(text.length / 4);

export async function pack(s: AiSettings, query: string, hits: Hit[]): Promise<string> {
  const lines = hits.map((h) => `- ${h.title}: ${h.text.slice(0, 280)}`).join('\n');
  if (!lines || !s.prefilterModel) return lines;
  const system = `Compress these notes into at most 8 short lines, keeping only what helps with: ${query.slice(0, 300)}. Keep numbers, company names and topics exactly; drop the rest. Reply as JSON: {"text": "..."}`;
  try {
    const out = JSON.parse(await chat({ baseUrl: `${s.ollamaUrl}/v1`, key: '', model: s.prefilterModel, label: 'ollama' }, system, lines)) as { text?: unknown };
    return typeof out.text === 'string' && out.text.trim() ? out.text.trim() : lines;
  } catch {
    return lines; // the local model is optional; the plain top records still go
  }
}

export interface Use {
  task: string;
  at: string;
  by: string;
  /** Estimated tokens sent, and how many of them came from recall. */
  sent: number;
  recalled: number;
  records: number;
}

const recent: Use[] = [];

export function noteUse(u: Use) {
  recent.unshift(u);
  recent.splice(20);
}

/** The last twenty calls, newest first. Kept in memory only. */
export const usage = () => [...recent];
