import { useMemo, useState } from 'react';
import { Icon } from '@/design-system/Icon';
import { Island } from '@/features/system-design/ui/Island';
import { catalogByGroup } from '../catalog';

import { LIBRARY_MIME } from './dnd';

/** Left floating library. Drag a component onto the canvas, or click to drop it in the centre. */
export function Library({ onAdd }: { onAdd: (kind: string) => void }) {
  const [query, setQuery] = useState('');

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalogByGroup;
    return catalogByGroup
      .map(([group, entries]) => [group, entries.filter((e) => e.item.label.toLowerCase().includes(q) || e.kind.includes(q))] as const)
      .filter(([, entries]) => entries.length > 0);
  }, [query]);

  return (
    <Island className="library" aria-label="Component library">
      <div className="library__search">
        <Icon name="search" size={15} />
        <input placeholder="Search components" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="library__list">
        {groups.map(([group, entries]) => (
          <section key={group}>
            <h3 className="library__group">{group}</h3>
            {entries.map(({ kind, item }) => (
              <button
                key={kind}
                type="button"
                className="library__item"
                draggable
                title={item.blurb}
                onClick={() => onAdd(kind)}
                onDragStart={(e) => {
                  e.dataTransfer.setData(LIBRARY_MIME, kind);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
              >
                <Icon name={item.icon} size={16} />
                {item.label}
              </button>
            ))}
          </section>
        ))}
        {groups.length === 0 && <p className="library__empty">No component matches “{query}”.</p>}
      </div>
    </Island>
  );
}
