import { Badge } from '../../../../design-system/Badge';
import { Icon } from '../../../../design-system/Icon';
import { cx } from '../../../../shared/lib/cx';
import { bulletOf, type Ranked } from '../../model/resume';

type Props = { ranked: Ranked; picked: boolean; onToggle: () => void };

/** One accomplishment in the builder: tick it to put its bullet on the resume. */
export function BuilderRow({ ranked: { acc, matched }, picked, onToggle }: Props) {
  return (
    <li>
      <label className={cx('flex cursor-pointer gap-3 rounded-m border px-4 py-3 transition-colors', picked ? 'border-accent bg-accent-soft' : 'border-line hover:bg-fill')}>
        <input type="checkbox" checked={picked} onChange={onToggle} className="mt-1 size-4 shrink-0 accent-accent" />
        <span className="flex min-w-0 flex-col gap-1.5">
          <span className="flex items-center gap-2 text-sm font-medium text-ink">
            {acc.strongest && <Icon name="star" size={13} className="fill-current text-accent" />}
            {acc.title}
            <span className="font-normal text-ink-4">{acc.year}</span>
          </span>
          <span className="text-sm text-ink-3">{bulletOf(acc)}</span>
          {matched.length > 0 && (
            <span className="flex flex-wrap gap-1.5">
              {matched.map((s) => (
                <Badge key={s} tone="accent">
                  {s}
                </Badge>
              ))}
            </span>
          )}
        </span>
      </label>
    </li>
  );
}
