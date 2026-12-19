// OpenAI-compatible chat completions: OpenAI itself, OpenRouter, LM Studio, and Ollama's /v1.

import { AiError, jsonIn, schemaNote, type Ask, type Provider } from './provider.ts';

type Options = { baseUrl: string; key: string; model: string; label: string };

export async function chat({ baseUrl, key, model }: Options, system: string, prompt: string) {
  const res = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
    body: JSON.stringify({ model, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }] }),
    signal: AbortSignal.timeout(5 * 60_000),
  }).catch((err: unknown) => {
    throw new AiError(`Could not reach ${baseUrl}: ${err instanceof Error ? err.message : String(err)}`);
  });
  const body = (await res.json().catch(() => ({}))) as { choices?: { message?: { content?: string } }[]; error?: { message?: string } };
  if (!res.ok) throw new AiError(body.error?.message ?? `${baseUrl} answered ${res.status}`);
  return body.choices?.[0]?.message?.content ?? '';
}

export function openaiProvider(o: Options): Provider {
  if (!o.model) throw new AiError(`Pick a model for ${o.label} in Settings.`);
  return {
    by: `${o.label} · ${o.model}`,
    web: false,
    async ask({ system, prompt, schema }: Ask) {
      const text = await chat(o, `${system}\n\n${schemaNote(schema)}`, prompt);
      return { data: jsonIn(text), sources: [] };
    },
  };
}
