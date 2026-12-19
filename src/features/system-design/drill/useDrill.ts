import { useCallback, useMemo, useState } from 'react';
import { safeStorage } from '@/shared/lib/safeStorage';
import type { DrillCard } from './parseQuestions';

const KEY = 'sdp:drill:known';
const load = () => {
  try {
    return new Set<string>(JSON.parse(safeStorage.get(KEY) ?? '[]'));
  } catch {
    return new Set<string>();
  }
};
const shuffle = <T,>(xs: T[]) => [...xs].sort(() => Math.random() - 0.5);

/** Flashcard session: reveal, mark known (remembered) or again (back of the deck). */
export function useDrill(cards: DrillCard[], skipKnown: boolean) {
  const [known, setKnown] = useState(load);
  const [seed, setSeed] = useState(0);
  const deck = useMemo(() => shuffle(skipKnown ? cards.filter((c) => !known.has(c.id)) : cards), [cards, skipKnown, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const persist = (next: Set<string>) => {
    safeStorage.set(KEY, JSON.stringify([...next]));
    setKnown(next);
  };
  const advance = useCallback(() => {
    setRevealed(false);
    setIndex((i) => i + 1);
  }, []);

  return {
    card: deck[index] as DrillCard | undefined,
    position: Math.min(index + 1, deck.length),
    total: deck.length,
    revealed,
    knownCount: cards.filter((c) => known.has(c.id)).length,
    reveal: () => setRevealed(true),
    markKnown: () => {
      const card = deck[index];
      if (card) persist(new Set(known).add(card.id));
      advance();
    },
    again: advance,
    restart: () => {
      setSeed((s) => s + 1);
      setIndex(0);
      setRevealed(false);
    },
    resetKnown: () => persist(new Set()),
  };
}
