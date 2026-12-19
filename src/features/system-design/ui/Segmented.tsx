import { Link } from 'react-router-dom';
import { cx } from '@/shared/lib/cx';

export interface SegmentItem {
  id: string;
  label: string;
  to: string;
}

/** Route-driven segmented control (Apple style). Each segment is a link so tabs are deep-linkable. */
export function SegmentedNav({ items, activeId, label }: { items: SegmentItem[]; activeId: string; label: string }) {
  return (
    <nav className="segmented" aria-label={label}>
      {items.map((item) => (
        <Link
          key={item.id}
          to={item.to}
          className={cx('segmented__item', item.id === activeId && 'is-active')}
          aria-current={item.id === activeId ? 'page' : undefined}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
