// I17: a question someone reported ("merge k sorted lists") matched to the note or question bank
// answer that covers it. Plain word overlap: no model, works offline, and is cheap enough per render.

export interface Matchable {
  title: string;
  subtitle: string;
  to: string;
  group: string;
}

const STOP = new Set(
  'a an and are as at be by can do does for from how i in is it of on or the to what when where which why with you your me we they this that there one like app would should were was have has use used using work given find write implement design explain tell about vs versus between difference'.split(' '),
);

const stem = (w: string) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);

/** Content words, lower-cased, with a plural "s" dropped so "lists" meets "list". "k" and "2" count. */
export function wordsOf(text: string): string[] {
  return [...new Set(text.toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').split(' ').filter(Boolean).map(stem).filter((w) => !STOP.has(w)))];
}

/**
 * How well a reported question fits an item, 0 for no match: the item's title (almost) inside the
 * question, the question inside a longer title, a one-word title for a short question, or a big overlap.
 */
export function fit(question: string[], title: string[]): number {
  if (!question.length || !title.length) return 0;
  const shared = title.filter((w) => question.includes(w)).length;
  const covered = shared / title.length;
  const jaccard = shared / new Set([...question, ...title]).size;
  if (title.length >= 2 && covered >= 0.8) return 1 + jaccard;
  if (question.length >= 2 && shared === question.length && covered >= 0.5) return 1 + jaccard;
  if (title.length === 1 && question.length <= 2 && covered === 1) return 1;
  return jaccard >= 0.65 ? jaccard : 0;
}

/** The best item for a question, or undefined when nothing fits well enough. */
export function bestMatch<T extends Matchable>(items: { item: T; words: string[] }[], question: string): T | undefined {
  const q = wordsOf(question);
  let best: { item: T; score: number } | undefined;
  for (const x of items) {
    const score = fit(q, x.words);
    if (score > (best?.score ?? 0)) best = { item: x.item, score };
  }
  return best?.item;
}

/** Index once: each item with its title's words. */
export const indexFor = <T extends Matchable>(items: T[]) => items.map((item) => ({ item, words: wordsOf(item.title) }));
