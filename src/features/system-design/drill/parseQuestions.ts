export interface DrillCard {
  id: string;
  /** Where the card came from, e.g. a topic or case-study title. */
  source: string;
  sourceTo: string;
  /** Sub-group, e.g. "Kafka" from a "## Questions: Kafka" heading. */
  group: string;
  question: string;
  answer: string;
}

/**
 * Turn Markdown into flashcards. Every "### Q: …" heading is a question; the text until the next
 * heading is its answer. The nearest "## …" heading above it becomes the card's group.
 */
export function parseQuestions(markdown: string, source: string, sourceTo: string): DrillCard[] {
  const cards: DrillCard[] = [];
  let group = '';
  let current: DrillCard | null = null;
  let inFence = false;

  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) inFence = !inFence;
    const h2 = !inFence && /^##\s+(.*)$/.exec(line);
    const q = !inFence && /^###\s+Q:\s*(.*)$/.exec(line);
    const other = !inFence && /^#{1,3}\s/.test(line);
    if (current && (h2 || q || other)) {
      cards.push(current);
      current = null;
    }
    if (h2) group = h2[1].replace(/^(Interview questions|Questions)(:|\s—)?\s*/i, '') || 'General';
    if (q) current = { id: `${sourceTo}#${cards.length}`, source, sourceTo, group: group || 'General', question: q[1], answer: '' };
    else if (current) current.answer += `${line}\n`;
  }
  if (current) cards.push(current);
  return cards.map((c) => ({ ...c, answer: c.answer.trim() }));
}
