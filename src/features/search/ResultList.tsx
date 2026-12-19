import { useEffect, useRef } from 'react';
import { cx } from '@/shared/lib/cx';
import type { SearchItem } from './searchIndex';

interface ResultListProps {
  results: SearchItem[];
  active: number;
  query: string;
  onHover: (i: number) => void;
  onOpen: (i: number) => void;
}

/** Grouped result list with a single highlighted row that follows the keyboard. */
export function ResultList({ results, active, query, onHover, onOpen }: ResultListProps) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    list.current?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!results.length) return <p className="palette__empty">No results for “{query}”.</p>;

  return (
    <ul className="palette__results" id="palette-results" role="listbox" ref={list}>
      {results.map((item, i) => (
        <li key={item.id} role="presentation">
          {(i === 0 || results[i - 1].group !== item.group) && <div className="palette__group">{item.group}</div>}
          <div
            id={`opt-${item.id}`}
            role="option"
            aria-selected={i === active}
            className={cx('palette__item', i === active && 'is-active')}
            onMouseMove={() => onHover(i)}
            onClick={() => onOpen(i)}
          >
            <span className="palette__title">{item.title}</span>
            <span className="palette__subtitle">{item.subtitle}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
