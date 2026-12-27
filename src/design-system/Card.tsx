import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cx } from '../shared/lib/cx';
import { Icon, type IconName } from './Icon';

type Props = {
  icon: IconName;
  title: string;
  blurb: string;
  aside?: ReactNode;
  /** When set, the whole card is a link that lifts on hover. */
  to?: string;
};

const BASE = 'group flex h-full flex-col gap-3 rounded-lg border border-line bg-surface p-6 shadow-s';
const LIVE = 'transition duration-200 ease-soft hover:-translate-y-0.5 hover:border-line-strong hover:shadow-island';

export function Card({ icon, title, blurb, aside, to }: Props) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className={cx('grid size-10 place-items-center rounded-m', to ? 'bg-accent-soft text-accent' : 'bg-fill text-ink-3')}>
          <Icon name={icon} size={20} />
        </span>
        {aside}
      </div>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <p className="text-sm text-ink-3">{blurb}</p>
      {to && (
        <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-medium text-accent">
          Open
          <Icon name="arrowRight" size={14} className="transition-transform duration-200 group-hover:translate-x-0.5" />
        </span>
      )}
    </>
  );
  return to ? (
    <Link to={to} className={cx(BASE, LIVE, 'no-underline')}>
      {body}
    </Link>
  ) : (
    <div className={BASE}>{body}</div>
  );
}
