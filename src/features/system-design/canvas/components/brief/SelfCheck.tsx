import { useMemo } from 'react';
import { Icon } from '@/design-system/Icon';
import { cx } from '@/shared/lib/cx';
import type { SystemDesignSpec } from '../../../content/types';
import { getCatalogItem } from '../../catalog';
import type { ComponentNode } from '../../model/types';

/** Compares component kinds on your board with the reference — a hint, never the only right answer. */
export function SelfCheck({ reference, nodes }: { reference: SystemDesignSpec; nodes: ComponentNode[] }) {
  const expected = useMemo(
    () => [...new Set(reference.nodes.map((n) => n.kind))].filter((kind) => kind !== 'note'),
    [reference],
  );
  const present = new Set(nodes.map((n) => n.data.kind));
  const covered = expected.filter((kind) => present.has(kind)).length;

  return (
    <details className="revision">
      <summary>
        Compare with the reference · {covered}/{expected.length}
      </summary>
      <p>Open this after you finish. Different choices can be right if you can defend them.</p>
      <ul className="selfcheck">
        {expected.map((kind) => (
          <li key={kind} className={cx(present.has(kind) && 'is-done')}>
            <Icon name={present.has(kind) ? 'check' : getCatalogItem(kind).icon} size={15} />
            {getCatalogItem(kind).label}
          </li>
        ))}
      </ul>
    </details>
  );
}
