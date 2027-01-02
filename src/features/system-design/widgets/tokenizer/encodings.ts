// The OpenAI tokenizers the widget can run. Their files are large (the whole vocabulary), so each one
// is its own chunk and loads only when it is picked. Everything runs here; the text is never sent anywhere.

/** The part of a gpt-tokenizer encoding that the widget uses. */
export interface Encoder {
  encode(text: string, options?: { allowedSpecial?: Set<string>; disallowedSpecial?: Set<string> }): number[];
  decode(ids: number[]): string;
}

export type EncodingId = 'o200k_base' | 'cl100k_base' | 'r50k_base';

export const encodings: { id: EncodingId; label: string; about: string; load: () => Promise<Encoder> }[] = [
  { id: 'o200k_base', label: 'GPT-5, GPT-4o', about: 'about 200,000 tokens in its vocabulary', load: () => import('gpt-tokenizer/encoding/o200k_base') },
  { id: 'cl100k_base', label: 'GPT-4', about: 'about 100,000 tokens in its vocabulary', load: () => import('gpt-tokenizer/encoding/cl100k_base') },
  { id: 'r50k_base', label: 'GPT-2, GPT-3', about: 'about 50,000 tokens in its vocabulary', load: () => import('gpt-tokenizer/encoding/r50k_base') },
];

export const encodingOf = (id: EncodingId) => encodings.find((e) => e.id === id) ?? encodings[0];
