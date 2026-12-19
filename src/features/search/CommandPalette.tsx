import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@/design-system/Icon';
import { content } from '@/features/system-design/content/repository';
import { ResultList } from './ResultList';
import { searchItems } from './searchIndex';
import { buildSearchIndex } from './sources';
import './search.css';

const index = buildSearchIndex(content);

/** Spotlight-style search over topics, systems and pages. Arrow keys to move, Enter to open. */
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const results = useMemo(() => searchItems(index, query), [query]);

  useEffect(() => setActive(0), [query]);

  const open = (i: number) => {
    const item = results[i];
    if (!item) return;
    navigate(item.to);
    onClose();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, results.length - 1));
    else if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0));
    else if (e.key === 'Enter') open(active);
    else if (e.key === 'Escape') onClose();
    else return;
    e.preventDefault();
  };

  return (
    <div className="palette-backdrop" onMouseDown={onClose}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search" onMouseDown={(e) => e.stopPropagation()}>
        <div className="palette__field">
          <Icon name="search" size={18} />
          <input
            autoFocus
            placeholder="Search DSA, System Design and pages"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            role="combobox"
            aria-expanded
            aria-controls="palette-results"
            aria-activedescendant={results[active] ? `opt-${results[active].id}` : undefined}
          />
          <kbd>esc</kbd>
        </div>
        <ResultList results={results} active={active} onHover={setActive} onOpen={open} query={query} />
      </div>
    </div>
  );
}
