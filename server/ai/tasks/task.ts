// What one AI task is, and small helpers for writing its JSON schema and reading its input.

import type { Link } from '../../../src/features/tracker/model/aiTypes.ts';
import { TOPIC } from '../../../src/features/tracker/model/rounds.ts';
import type { JsonSchema } from '../provider.ts';
import type { MemKind } from '../../memory/records.ts';

export type Input = Record<string, unknown>;
export type Made = { sources: Link[]; by: string; today: string };

export interface Task {
  web: boolean;
  /** Check the request is in scope with the local model first (I9). */
  guard?: boolean;
  /** Input fields holding your own words: cleaned by the pre-filter before a cloud model sees them. */
  private: string[];
  /** Gathers more input on this machine before anything is sent, such as a page's text. */
  prepare?(input: Input): Promise<Input>;
  /** I23: the closest records from the local index, packed into input.recalled before the call. */
  recall?: { query(input: Input): string; kinds?: MemKind[]; k: number };
  system: string;
  schema: JsonSchema;
  prompt(input: Input): string;
  /** The cleaned result, or undefined when the answer is unusable. */
  finish(data: unknown, made: Made, input: Input): unknown;
}

export type JsonSchemaOf = Record<string, JsonSchema>;

export const str = { type: 'string' };
export const num = { anyOf: [{ type: 'number' }, { type: 'null' }] };
export const list = (items: JsonSchema) => ({ type: 'array', items });
export const oneOf = (values: string[]) => ({ type: 'string', enum: values });
export const obj = (properties: Record<string, JsonSchema>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const topic = oneOf(Object.keys(TOPIC));
export const sources = list(obj({ title: str, url: str }));

/** A string field of the input, trimmed and capped. */
export const text = (input: Input, key: string, max = 2000) => (typeof input[key] === 'string' ? (input[key] as string).trim().slice(0, max) : '');
/** A list of strings from the input, as "a, b, c". */
export const words = (input: Input, key: string) => (Array.isArray(input[key]) ? (input[key] as unknown[]).filter((x) => typeof x === 'string').slice(0, 30).join(', ') : '');

export const NEVER_INVENT = 'If you do not know something, leave it empty rather than guessing. Never invent a URL: only give links you actually found or are sure of.';
