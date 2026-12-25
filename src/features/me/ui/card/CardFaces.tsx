import { Icon } from '../../../../design-system/Icon';
import { cx } from '../../../../shared/lib/cx';
import type { CardData, Finish } from '../../model/card';
import { linkIcon } from '../../model/links';
import { FACE } from './finishes';

// Type and padding on the card follow the card's own width (cqw), so it holds the same text at any size.
const SHELL = 'absolute inset-0 flex flex-col overflow-hidden rounded-[22px] p-[6%] backface-hidden ring-1 ring-inset ring-white/10';

/** The light that follows the pointer across the card, from the --gx/--gy the card sets. */
const Glare = ({ f }: { f: Finish }) => (
  <span
    aria-hidden
    className={cx(
      'pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_var(--gx,30%)_var(--gy,20%),rgb(255_255_255/0.55),transparent_42%)] opacity-40 transition-opacity duration-300 group-hover:opacity-90',
      FACE[f].glare,
    )}
  />
);

export function CardFront({ d, f }: { d: CardData; f: Finish }) {
  const s = FACE[f];
  return (
    <div className={cx(SHELL, s.bg, s.ink)}>
      <Glare f={f} />
      <div className="relative flex items-start justify-between">
        <span className={cx('grid size-[min(8.8cqw,3rem)] place-items-center rounded-full text-[min(2.9cqw,1rem)] font-semibold tracking-wider ring-1', s.ring)}>{d.initials}</span>
        <span className={cx('text-[min(1.85cqw,10px)] font-medium tracking-[0.28em] uppercase', s.sub)}>{d.years && `${d.years} experience`}</span>
      </div>
      <div className="relative mt-auto flex flex-col gap-1">
        <span className="text-[min(5.9cqw,2rem)] leading-tight font-semibold tracking-tight">{d.name}</span>
        <span className={cx('truncate text-[min(2.6cqw,0.875rem)]', s.sub)}>
          {d.headline}
          {d.company && ` · ${d.company}`}
        </span>
      </div>
      <span className={cx('relative my-[3%] shrink-0 h-px w-full', s.rule)} />
      <div className="relative flex items-end justify-between gap-3">
        <span className="flex min-w-0 flex-wrap gap-[1.1cqw]">
          {d.stack.map((x) => (
            <span key={x} className={cx('max-w-full truncate rounded-full px-[1.8cqw] py-[0.4cqw] text-[min(2.05cqw,11px)] leading-tight font-medium', s.chip)}>
              {x}
            </span>
          ))}
        </span>
        {d.location && <span className={cx('shrink-0 text-[min(2.2cqw,12px)]', s.sub)}>{d.location}</span>}
      </div>
    </div>
  );
}

export function CardBack({ d, f }: { d: CardData; f: Finish }) {
  const s = FACE[f];
  return (
    <div className={cx(SHELL, s.bg, s.ink, '[transform:rotateY(180deg)]')}>
      <Glare f={f} />
      <span className={cx('relative text-[10px] font-medium tracking-[0.28em] uppercase', s.sub)}>{d.name}</span>
      <p className="relative mt-3 line-clamp-4 text-[15px] leading-snug font-medium">{d.line || `${d.headline}${d.company ? ` at ${d.company}` : ''}.`}</p>
      <span className={cx('relative my-[4%] h-px w-full', s.rule)} />
      <ul className="relative mt-auto flex flex-col gap-1.5 text-sm">
        {d.email && (
          <li className="flex items-center gap-2">
            <Icon name="mail" size={14} className={s.sub} />
            <span className="min-w-0 truncate">{d.email}</span>
          </li>
        )}
        {d.links.slice(0, 3).map((l) => (
          <li key={l.url} className="flex items-center gap-2">
            <Icon name={linkIcon(l.url)} size={14} className={s.sub} />
            <span className="min-w-0 truncate">{l.url.replace(/^https?:\/\//, '')}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
