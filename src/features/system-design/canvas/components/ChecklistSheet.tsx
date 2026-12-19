import { Icon } from '@/design-system/Icon';
import { Sheet } from '@/features/system-design/ui/Island';
import { cx } from '@/shared/lib/cx';
import type { ChecklistLensApi } from '../hooks/useChecklistLens';

/** Principles of a production-grade system, each mapped to where this design satisfies it. */
export function ChecklistSheet({ lens }: { lens: ChecklistLensApi }) {
  return (
    <Sheet title="Design checklist" subtitle="Select a principle to see where the design meets it" onClose={lens.close}>
      <ol className="principles">
        {lens.items.map((item, i) => {
          const isActive = lens.active?.id === item.id;
          return (
            <li key={item.id} className={cx('principle', isActive && 'is-active')}>
              <button type="button" className="principle__head" onClick={() => lens.toggle(item.id)} aria-expanded={isActive}>
                <span className="principle__num">{String(i + 1).padStart(2, '0')}</span>
                <span className="principle__title">{item.title}</span>
                <Icon name="chevronRight" size={14} className="principle__chevron" />
              </button>
              {isActive && <p className="principle__how">{item.how}</p>}
            </li>
          );
        })}
      </ol>
    </Sheet>
  );
}
