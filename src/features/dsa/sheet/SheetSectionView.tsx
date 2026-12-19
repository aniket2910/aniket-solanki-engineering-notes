import { pageId, sectionConcepts, type SheetItem, type SheetSection } from '../data';
import { useProgress } from '../progress/store';
import { ConceptCards } from './ConceptCards';
import { ProblemRow } from './ProblemRow';

type Props = { section: SheetSection; items: SheetItem[]; showConcepts: boolean };

export function SheetSectionView({ section, items, showConcepts }: Props) {
  const progress = useProgress();
  const concepts = showConcepts ? (sectionConcepts[section.num] ?? []) : [];
  if (!items.length && !concepts.length) return null;
  const revised = section.items.filter((i) => progress.items[pageId.problem(i.slug)]?.reviews).length;

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-xl font-semibold text-ink">
          <span className="text-ink-4">{section.num}.</span> {section.title}
        </h2>
        <span className="text-xs text-ink-4">
          {revised}/{section.items.length} revised
        </span>
        <progress
          value={revised}
          max={section.items.length}
          aria-label={`${section.title} progress`}
          className="h-1 w-24 appearance-none overflow-hidden rounded-full [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-fill-strong [&::-webkit-progress-value]:bg-accent"
        />
      </header>
      {concepts.length > 0 && <ConceptCards concepts={concepts} />}
      {items.length > 0 && (
        <ol className="flex flex-col">
          {items.map((i) => (
            <li key={i.slug}>
              <ProblemRow item={i} n={section.items.indexOf(i) + 1} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
