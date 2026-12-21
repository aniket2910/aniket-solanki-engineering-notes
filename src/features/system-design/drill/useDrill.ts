import { useCallback, useMemo, useState } from 'react';
import { drillKnown } from '../sync/state';
import type { DrillCard } from './parseQuestions';

const shuffle = <T,>(xs: T[]) => [...xs].sort(() => Math.random() - 0.5);

/** Flashcard session: reveal, mark known (remembered) or again (back of the deck). */
export function useDrill(cards: DrillCard[], skipKnown: boolean) {
  const knownIds = drillKnown.use();
  const known = useMemo(() => new Set(knownIds), [knownIds]);
  const [seed, setSeed] = useState(0);
  const deck = useMemo(() => shuffle(skipKnown ? cards.filter((c) => !known.has(c.id)) : cards), [cards, skipKnown, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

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
      if (card) drillKnown.update((ids) => (ids.includes(card.id) ? ids : [...ids, card.id]));
      advance();
    },
    again: advance,
    restart: () => {
      setSeed((s) => s + 1);
      setIndex(0);
      setRevealed(false);
    },
    resetKnown: () => drillKnown.update(() => []),
  };
}
