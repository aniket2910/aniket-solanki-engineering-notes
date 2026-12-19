import type { ProblemNote } from '@content/types.ts';
import { Badge } from '../../../design-system/Badge';
import { Icon } from '../../../design-system/Icon';
import { Difficulty } from '../blocks/Difficulty';
import { Markdown } from '../blocks/Markdown';
import { practiceSite, type SheetItem, type SheetSection } from '../data';

type Props = { item: SheetItem & { section: SheetSection }; note: ProblemNote; solved: boolean };

export function ProblemHeader({ item, note, solved }: Props) {
  const n = item.section.items.findIndex((i) => i.slug === note.slug) + 1;
  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 text-xs text-ink-4">
        <span>
          {item.section.title} · #{n}
        </span>
        <Difficulty level={item.difficulty} />
        {solved && <Badge tone="accent">Solved</Badge>}
      </div>
      <h1 className="text-4xl font-semibold text-ink">{item.title}</h1>
      <p className="text-lg text-ink-3">
        <Markdown text={note.gist} inline />
      </p>
      <div className="flex flex-wrap gap-2">
        <Badge tone="accent">{note.pattern}</Badge>
        {note.topics.map((t) => (
          <Badge key={t}>{t}</Badge>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <a href={item.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium no-underline">
          Open on {practiceSite(item.link)} <Icon name="arrowRight" size={13} className="-rotate-45" />
        </a>
        <span className="text-ink-3">
          {note.companies.length ? `Reported at ${note.companies.join(' · ')}` : 'Common as a warm-up or screening question'}
        </span>
      </div>
    </header>
  );
}
