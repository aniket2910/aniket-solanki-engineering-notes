import { useEffect, useState } from 'react';
import { bestMatch, indexFor } from './match';
import type { SearchItem } from './searchIndex';

type Matcher = (question: string) => SearchItem | undefined;

// The notes worth practising from: problems, concepts, System Design pages and question bank answers.
const KEEP = new Set(['DSA problems', 'DSA concepts', 'Topics', 'Systems', 'Questions']);
let loading: Promise<Matcher> | null = null;

const load = () =>
  (loading ??= Promise.all([import('./sources'), import('../system-design/content/repository')]).then(([s, r]) => {
    const index = indexFor(s.buildSearchIndex(r.content).filter((i) => KEEP.has(i.group)));
    return (q: string) => bestMatch(index, q);
  }));

/** Finds the note for a question once the notes index has loaded (lazily, so Track stays light). */
export function useMatcher(): Matcher | undefined {
  const [match, setMatch] = useState<Matcher>();
  useEffect(() => {
    let live = true;
    void load().then((m) => live && setMatch(() => m));
    return () => {
      live = false;
    };
  }, []);
  return match;
}
