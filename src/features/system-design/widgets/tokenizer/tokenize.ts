// Turns text into coloured pieces: the characters to show, and the token ids behind them.

import type { Encoder } from './encodings';

export interface Piece {
  text: string;
  ids: number[];
}

// Text like "<|endoftext|>" is treated as normal text. By default the library throws on it.
const PLAIN = { allowedSpecial: new Set<string>(), disallowedSpecial: new Set<string>() };

/**
 * Most tokens are whole characters, so one piece has one id. But a token can also be a few bytes of
 * one character (an emoji, a Hindi letter). Such tokens cannot be shown alone, so ids are collected
 * until together they give the next characters of the text.
 */
export function toPieces(encoder: Encoder, text: string): Piece[] {
  const pieces: Piece[] = [];
  let at = 0;
  let ids: number[] = [];
  for (const id of encoder.encode(text, PLAIN)) {
    ids.push(id);
    const shown = encoder.decode(ids);
    if (!shown || !text.startsWith(shown, at)) continue;
    pieces.push({ text: shown, ids });
    at += shown.length;
    ids = [];
  }
  if (ids.length) pieces.push({ text: text.slice(at), ids });
  return pieces;
}

export const countTokens = (pieces: Piece[]) => pieces.reduce((sum, p) => sum + p.ids.length, 0);

export const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;
