import { useMemo, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { usePopover } from '@/design-system/form/usePopover';
import { Icon } from '@/design-system/Icon';
import { cx } from '@/shared/lib/cx';
import { filterNodes, type PathNode } from './path';

type Props = { label: string; nodes: PathNode[]; active?: string; text?: string };

/** From this many pages the list gets a search box. */
const LONG = 10;

/** The arrow beside a crumb: a list of every page at that level. Up and Down move through it. */
export function PathMenu({ label, nodes, active, text }: Props) {
  const pop = usePopover({ width: 340, height: 420 });
  const [query, setQuery] = useState('');
  const shown = useMemo(() => filterNodes(nodes, query), [nodes, query]);
  const toggle = () => (pop.open ? pop.hide() : (setQuery(''), pop.show()));

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    pop.panel.onKeyDown(e);
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const stops = [...e.currentTarget.querySelectorAll<HTMLElement>('input, a')];
    stops[stops.indexOf(document.activeElement as HTMLElement) + step]?.focus();
  };

  return (
    // On a phone the panel is as wide as the bar, so it is placed from the bar and not from the arrow.
    <div ref={pop.root} className="flex shrink-0 sm:relative">
      <button
        ref={pop.trigger}
        type="button"
        aria-expanded={pop.open}
        aria-label={label}
        title={label}
        onClick={toggle}
        className={cx('flex h-7 cursor-pointer items-center gap-1 rounded-full px-1.5 text-ink-4 transition-colors hover:bg-fill hover:text-ink', pop.open && 'bg-fill text-ink')}
      >
        {text}
        <Icon name="chevronDown" size={14} className={cx('transition-transform', pop.open && 'rotate-180')} />
      </button>
      {pop.open && (
        <div onKeyDown={onKeyDown} className={cx('absolute inset-x-3 top-full z-40 mt-1.5 flex max-h-[min(26rem,70vh)] flex-col overflow-hidden rounded-m bg-surface shadow-island sm:inset-x-auto sm:w-85', pop.place.right ? 'sm:right-0' : 'sm:left-0')}>
          {nodes.length >= LONG && (
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Find in ${nodes.length} pages`}
              aria-label="Find a page in this list"
              className="border-b border-line bg-transparent px-4 py-2.5 text-sm text-ink outline-none placeholder:text-ink-4"
            />
          )}
          <ul className="overflow-y-auto overscroll-contain p-1.5">
            {shown.map((n, i) => (
              <li key={n.to}>
                {n.group && n.group !== shown[i - 1]?.group && <p className="px-2.5 pt-3 pb-1 text-xs font-semibold text-ink-4">{n.group}</p>}
                <Link
                  to={n.to!}
                  onClick={pop.hide}
                  aria-current={n.to === active ? 'page' : undefined}
                  ref={n.to === active && !query ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
                  className={cx('flex items-center justify-between gap-3 rounded-sm px-2.5 py-1.5 text-sm no-underline hover:bg-fill focus-visible:bg-fill', n.to === active ? 'font-medium text-ink' : 'text-ink-2')}
                >
                  {n.label}
                  {n.to === active && <Icon name="check" size={13} className="shrink-0 text-accent" />}
                </Link>
              </li>
            ))}
            {!shown.length && <li className="px-2.5 py-3 text-sm text-ink-3">No page with that name.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
