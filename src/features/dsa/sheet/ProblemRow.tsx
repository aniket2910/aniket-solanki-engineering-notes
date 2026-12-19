import { Link } from 'react-router-dom';
import { Difficulty } from '../blocks/Difficulty';
import { dsaPath, notes, pageId, type SheetItem } from '../data';
import { useProgress } from '../progress/store';
import { statusOf } from '../status';
import { StatusDot } from '../StatusDot';
import { cx } from '../../../shared/lib/cx';

export function ProblemRow({ item, n }: { item: SheetItem; n: number }) {
  const note = notes[item.slug];
  const status = statusOf(useProgress().items[pageId.problem(item.slug)]);
  return (
    <Link
      to={dsaPath.problem(item.slug)}
      className={cx(
        'grid grid-cols-[2rem_1fr_auto] items-center gap-3 rounded-m px-3 py-2.5 no-underline transition-colors hover:bg-fill sm:grid-cols-[2rem_1fr_5rem_6rem]',
        !note && 'opacity-60',
      )}
    >
      <span className="text-xs text-ink-4 tabular-nums">{n}</span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm text-ink">{item.title}</span>
        {note && <span className="truncate text-xs text-ink-4">{note.pattern}</span>}
      </span>
      <span className="hidden sm:block">
        <Difficulty level={item.difficulty} />
      </span>
      <span className="justify-self-end">
        {status.label ? <StatusDot status={status} /> : !note && <span className="text-xs text-ink-4">notes coming</span>}
      </span>
    </Link>
  );
}
