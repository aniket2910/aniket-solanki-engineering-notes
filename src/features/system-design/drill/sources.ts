import { content } from '../content/repository';
import { parseQuestions, type DrillCard } from './parseQuestions';

export interface DrillSource {
  id: string;
  label: string;
  kind: 'Fundamentals';
  cards: DrillCard[];
}

/** Every page that contains "### Q:" questions becomes a drill source. */
export const drillSources: DrillSource[] = [
  ...content.fundamentals.map((f) => ({
    id: `fundamentals/${f.slug}`,
    label: f.title,
    kind: 'Fundamentals' as const,
    cards: parseQuestions(f.body, f.title, `/read/system-design/fundamentals/${f.slug}`),
  })),
].filter((s) => s.cards.length > 0);
