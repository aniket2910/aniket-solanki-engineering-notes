import type { PlaybookSection } from './types';
import { PlaybookItemRow } from './PlaybookItemRow';

interface Props {
  section: PlaybookSection;
  index: number;
  done: Set<string>;
  onToggle: (id: string) => void;
}

export function PlaybookSectionView({ section, index, done, onToggle }: Props) {
  const covered = section.items.filter((i) => done.has(`${section.id}.${i.id}`)).length;
  return (
    <section className="pb-section" id={section.id}>
      <header className="pb-section__head">
        <span className="pb-section__num">{String(index + 1).padStart(2, '0')}</span>
        <div>
          <h2>{section.title}</h2>
          <p>{section.lead}</p>
        </div>
        <span className="pb-section__count">
          {covered}/{section.items.length}
        </span>
      </header>
      <ul className="pb-list">
        {section.items.map((item) => {
          const id = `${section.id}.${item.id}`;
          return <PlaybookItemRow key={id} item={item} checked={done.has(id)} onToggle={() => onToggle(id)} />;
        })}
      </ul>
    </section>
  );
}
