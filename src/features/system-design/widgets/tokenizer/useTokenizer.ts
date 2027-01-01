import { useEffect, useState } from 'react';
import { encodingOf, type EncodingId } from './encodings';
import { toPieces, type Piece } from './tokenize';

type Result = { text: string; pieces: Piece[] };

/** Splits `text` with the chosen tokenizer, loading it first if needed. Keeps the last result while it loads. */
export function useTokenizer(encoding: EncodingId, text: string) {
  const [result, setResult] = useState<Result>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    encodingOf(encoding)
      .load()
      .then((encoder) => {
        if (!current) return;
        setResult({ text, pieces: toPieces(encoder, text) });
        setFailed(false);
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [encoding, text]);

  return { result, failed };
}
