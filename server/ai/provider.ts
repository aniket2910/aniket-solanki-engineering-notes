// One shape for every AI provider: a system prompt, a user prompt and a JSON schema in, parsed
// JSON and any web sources out.

import type { Link } from '../../src/features/tracker/model/aiTypes.ts';

export type JsonSchema = Record<string, unknown>;

export interface Ask {
  system: string;
  prompt: string;
  schema: JsonSchema;
  /** Search the web. Only Anthropic and Claude Code can; the others answer from what they know. */
  web: boolean;
  /** For long jobs you can stop (Job Scout). Claude Code honours both; the others ignore them. */
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface Answer {
  data: unknown;
  sources: Link[];
}

export interface Provider {
  /** "anthropic · claude-opus-5-5": stored next to each result. */
  by: string;
  web: boolean;
  ask(q: Ask): Promise<Answer>;
}

export class AiError extends Error {}

/** The last JSON object in a reply, for providers that cannot be held to a schema. */
export function jsonIn(text: string): unknown {
  const fenced = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((m) => m[1]);
  const candidates = [...fenced.reverse(), text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)];
  for (const c of candidates) {
    try {
      return JSON.parse(c);
    } catch {
      // try the next one
    }
  }
  throw new AiError('The model did not return JSON. Try again.');
}

/** The schema in words, for providers without structured output. */
export const schemaNote = (schema: JsonSchema) => `Reply with one JSON object and nothing else. It must match this JSON Schema:\n${JSON.stringify(schema)}`;
