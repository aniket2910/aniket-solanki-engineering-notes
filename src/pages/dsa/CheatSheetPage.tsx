// Every written page condensed to what you'd glance at in the ten minutes before a call.

import { Link } from 'react-router-dom';
import { Page, PageHeader, Section } from '../../design-system/Page';
import { Difficulty } from '../../features/dsa/blocks/Difficulty';
import { Markdown } from '../../features/dsa/blocks/Markdown';
import { allItems, concepts, dsaPath, notes } from '../../features/dsa/data';

const CARD = 'rounded-m border border-line bg-surface p-4 no-underline transition-colors hover:border-line-strong';

export default function CheatSheetPage() {
  const items = allItems.filter((i) => notes[i.slug]);
  return (
    <Page>
      <PageHeader eyebrow="DSA · Night before" title="Cheat sheet" lead="Every concept's recap, then each problem as pattern, optimal complexity and the words to say." />
      <Section title="Concepts">
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.values(concepts).map((c) => (
            <Link key={c.slug} to={dsaPath.concept(c.slug)} className={CARD}>
              <p className="mb-2 font-medium text-ink">{c.title}</p>
              <ul className="flex list-disc flex-col gap-1 pl-4 text-sm text-ink-3">
                {c.recap.map((r) => (
                  <li key={r}>
                    <Markdown text={r} inline />
                  </li>
                ))}
              </ul>
            </Link>
          ))}
        </div>
      </Section>
      <Section title="Problems">
        <div className="flex flex-col">
          {items.map((i) => {
            const n = notes[i.slug];
            const best = n.approaches[n.approaches.length - 1].complexity;
            return (
              <Link key={`${i.section.num}-${i.slug}`} to={dsaPath.problem(i.slug)} className="grid gap-1 rounded-m px-3 py-3 no-underline hover:bg-fill sm:grid-cols-[1.3fr_1fr_0.6fr_0.6fr_2fr] sm:gap-4">
                <span className="text-sm text-ink">
                  {i.title} <Difficulty level={i.difficulty} />
                </span>
                <span className="text-sm text-ink-2">{n.pattern}</span>
                <code className="self-start">{best.time}</code>
                <code className="self-start">{best.space}</code>
                <span className="text-xs text-ink-4">{n.interview.keywords.map((k) => k.term).join(' · ')}</span>
              </Link>
            );
          })}
        </div>
      </Section>
    </Page>
  );
}
