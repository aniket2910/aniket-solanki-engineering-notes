import { Badge } from '../../../../design-system/Badge';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { IconButton } from '../../../../design-system/IconButton';
import { cx } from '../../../../shared/lib/cx';
import type { Accomplishment } from '../../model/types';
import { checkBullet, isAchievement, LANES, WIN_KIND } from '../../model/lanes';
import { bulletOf } from '../../model/resume';

type Props = {
  acc: Accomplishment;
  role?: string;
  stories: number;
  onStar: () => void;
  onEdit: () => void;
  onRemove: () => void;
  onStory: () => void;
};

/** One accomplishment: the number up front, the resume line below, and a way to turn it into a story. */
export function AccomplishmentCard({ acc: a, role, stories, onStar, onEdit, onRemove, onStory }: Props) {
  return (
    <article className="flex h-full flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-s">
      <header className="flex items-start gap-3">
        <button
          type="button"
          onClick={onStar}
          aria-pressed={a.strongest}
          aria-label={a.strongest ? 'Unmark as one of your strongest' : 'Mark as one of your strongest'}
          className={cx('mt-0.5 cursor-pointer transition-colors', a.strongest ? 'text-accent' : 'text-ink-4 hover:text-ink-2')}
        >
          <Icon name="star" size={18} className={a.strongest ? 'fill-current' : ''} />
        </button>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-ink">{a.title}</h3>
          {(role || isAchievement(a.kind)) && <p className="text-xs text-ink-4">{[isAchievement(a.kind) && WIN_KIND[a.kind], role].filter(Boolean).join(' · ')}</p>}
        </div>
        <IconButton icon="pencil" label={`Edit ${a.title}`} onClick={onEdit} small />
        <IconButton icon="trash" label={`Delete ${a.title}`} onClick={onRemove} small />
      </header>
      {a.metric && <p className="text-lg font-semibold text-accent tabular-nums">{a.metric}</p>}
      <p className="text-sm text-ink-2">{bulletOf(a)}</p>
      {a.bullet && checkBullet(a.bullet).length > 0 && <p className="text-xs text-viz-2">{checkBullet(a.bullet)[0]}</p>}
      <footer className="mt-auto flex flex-wrap items-center gap-2">
        {a.lanes.map((l) => (
          <Badge key={l} tone="info">
            {LANES[l]}
          </Badge>
        ))}
        {a.skills.map((s) => (
          <Badge key={s} tone="faint">
            {s}
          </Badge>
        ))}
        <Button small variant="ghost" className="ml-auto" onClick={onStory}>
          <Icon name="chat" size={13} />
          {stories ? `${stories} stor${stories === 1 ? 'y' : 'ies'} · add` : 'Make a story'}
        </Button>
      </footer>
    </article>
  );
}
