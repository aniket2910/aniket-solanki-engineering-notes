import { useMemo } from 'react';
import { cx } from '@/shared/lib/cx';
import { scrollToId } from '@/shared/lib/scrollToId';
import { useScrollSpy } from '@/shared/hooks/useScrollSpy';
import type { TocEntry } from './extractToc';

/** Sticky "On this page" list that highlights the section you are reading. */
export function Toc({ entries }: { entries: TocEntry[] }) {
  const ids = useMemo(() => entries.map((e) => e.id), [entries]);
  const active = useScrollSpy(ids);
  if (!entries.length) return null;

  return (
    <nav className="toc" aria-label="On this page">
      <div className="toc__title">On this page</div>
      {entries.map((entry) => (
        <a
          key={`${entry.id}-${entry.depth}`}
          href={`#${entry.id}`}
          className={cx('toc__item', entry.depth === 3 && 'toc__item--sub', active === entry.id && 'is-active')}
          onClick={(e) => {
            e.preventDefault();
            scrollToId(entry.id);
          }}
        >
          {entry.text}
        </a>
      ))}
    </nav>
  );
}
