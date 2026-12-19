import { useMemo, useState } from 'react';
import { notes, pageId, sheet } from '../data';
import { isDue } from '../progress/actions';
import { useProgress } from '../progress/store';

export type SheetFilter = 'all' | 'ready' | 'due' | 'todo';

export const FILTERS: { value: SheetFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'ready', label: 'Has notes' },
  { value: 'due', label: 'Due today' },
  { value: 'todo', label: 'Not revised' },
];

/** The sheet narrowed by a search box (title or pattern) and one status filter. */
export function useSheetFilter() {
  const progress = useProgress();
  const [filter, setFilter] = useState<SheetFilter>('all');
  const [query, setQuery] = useState('');

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sheet.map((section) => ({
      section,
      items: section.items.filter((i) => {
        const p = progress.items[pageId.problem(i.slug)];
        if (q && !`${i.title} ${notes[i.slug]?.pattern ?? ''}`.toLowerCase().includes(q)) return false;
        if (filter === 'ready') return !!notes[i.slug];
        if (filter === 'due') return isDue(p);
        if (filter === 'todo') return !p?.reviews;
        return true;
      }),
    }));
  }, [progress, filter, query]);

  return { sections, filter, setFilter, query, setQuery, showConcepts: !query && filter !== 'due' };
}
