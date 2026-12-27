import { Reorder, useDragControls } from 'motion/react';
import type { ReactNode } from 'react';
import { cx } from '../shared/lib/cx';
import { Icon } from './Icon';

type Props<T extends string> = {
  items: T[];
  onReorder: (next: T[]) => void;
  /** Names the list for screen readers. */
  label: string;
  /** Items that stay put (they can still be passed by others), like section headers. */
  fixed?: (item: T) => boolean;
  /** Readable name of an item, for its handle. */
  name: (item: T) => string;
  className?: string;
  children: (item: T, handle: ReactNode) => ReactNode;
};

/**
 * A list you reorder by dragging an item's handle, with a spring as items make room. The handle
 * also moves its item with the arrow keys, so the list works without a mouse.
 */
export function Sortable<T extends string>({ items, onReorder, label, fixed, name, className, children }: Props<T>) {
  const move = (item: T, by: -1 | 1) => {
    const i = items.indexOf(item);
    const j = i + by;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onReorder(next);
  };
  return (
    <Reorder.Group as="ol" axis="y" values={items} onReorder={onReorder} aria-label={label} className={cx('flex flex-col gap-1.5', className)}>
      {items.map((item) => (
        <Row key={item} item={item} still={!!fixed?.(item)} name={name(item)} onMove={(by) => move(item, by)}>
          {(handle) => children(item, handle)}
        </Row>
      ))}
    </Reorder.Group>
  );
}

type RowProps<T> = { item: T; still: boolean; name: string; onMove: (by: -1 | 1) => void; children: (handle: ReactNode) => ReactNode };

function Row<T extends string>({ item, still, name, onMove, children }: RowProps<T>) {
  const controls = useDragControls();
  const handle = still ? null : (
    <button
      type="button"
      aria-label={`Move ${name}: drag, or press the up and down arrow keys`}
      onPointerDown={(e) => controls.start(e)}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        e.preventDefault();
        onMove(e.key === 'ArrowUp' ? -1 : 1);
      }}
      className="flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-ink-4 transition-colors hover:bg-fill hover:text-ink-2 focus-visible:outline-2 focus-visible:outline-accent active:cursor-grabbing"
    >
      <Icon name="grip" size={15} />
    </button>
  );
  return (
    <Reorder.Item
      as="li"
      value={item}
      dragListener={false}
      dragControls={controls}
      whileDrag={{ scale: 1.015, boxShadow: '0 18px 40px -12px rgb(0 0 0 / 0.35)', zIndex: 10 }}
      transition={{ type: 'spring', stiffness: 600, damping: 42 }}
      className="relative list-none rounded-m"
    >
      {children(handle)}
    </Reorder.Item>
  );
}
