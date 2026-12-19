import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/design-system/Icon';
import { cx } from '@/shared/lib/cx';
import type { PlaybookItem } from './types';

interface Props {
  item: PlaybookItem;
  checked: boolean;
  onToggle: () => void;
}

/** One checklist line: tick it, or expand it for the reason and a line to say out loud. */
export function PlaybookItemRow({ item, checked, onToggle }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <li className={cx('pb-item', checked && 'is-checked', open && 'is-open')}>
      <div className="pb-item__row">
        <button type="button" className="pb-item__check" role="checkbox" aria-checked={checked} aria-label={`Mark “${item.title}” as covered`} onClick={onToggle}>
          {checked && <Icon name="check" size={14} strokeWidth={2.2} />}
        </button>
        <button type="button" className="pb-item__title" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {item.title}
          <Icon name="chevronRight" size={14} className="pb-item__chevron" />
        </button>
      </div>
      {open && (
        <div className="pb-item__body">
          <p>{item.why}</p>
          <blockquote className="pb-item__say">“{item.say}”</blockquote>
          {item.link && (
            <Link className="pb-item__link" to={`/read/system-design/fundamentals/${item.link}`}>
              Read the fundamentals
            </Link>
          )}
        </div>
      )}
    </li>
  );
}
