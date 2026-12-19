import { Link } from 'react-router-dom';
import { Button } from '@/features/system-design/ui/Button';
import { useHotkey } from '@/shared/hooks/useHotkey';
import { Markdown } from '../docs/Markdown';
import type { DrillCard } from './parseQuestions';
import { useDrill } from './useDrill';
import './drill.css';

interface Props {
  cards: DrillCard[];
  skipKnown: boolean;
  showSource?: boolean;
}

/** One question at a time: think, reveal, then be honest about whether you knew it. Space / K / A keys work too. */
export function DrillDeck({ cards, skipKnown, showSource }: Props) {
  const d = useDrill(cards, skipKnown);
  useHotkey(' ', (e) => (e.preventDefault(), d.revealed ? undefined : d.reveal()), !!d.card);
  useHotkey('k', d.markKnown, !!d.card && d.revealed);
  useHotkey('a', d.again, !!d.card && d.revealed);

  if (!d.card) {
    return (
      <div className="drill-done">
        <p className="drill-done__title">{d.total ? 'Deck complete.' : 'Nothing left to drill here.'}</p>
        <p className="muted">
          {d.knownCount} of {cards.length} marked as known.
        </p>
        <div className="drill-actions">
          <Button variant="primary" icon="reset" onClick={d.restart}>Go again</Button>
          {d.knownCount > 0 && <Button variant="ghost" onClick={d.resetKnown}>Forget what I marked known</Button>}
        </div>
      </div>
    );
  }

  return (
    <article className="drill-card" aria-live="polite">
      <div className="drill-card__meta">
        <span>
          {showSource && <Link to={d.card.sourceTo}>{d.card.source}</Link>}
          {showSource && ' · '}
          {d.card.group}
        </span>
        <span>
          {d.position} / {d.total}
        </span>
      </div>
      <h2 className="drill-card__q">{d.card.question}</h2>
      {d.revealed ? (
        <>
          <div className="drill-card__a">
            <Markdown>{d.card.answer}</Markdown>
          </div>
          <div className="drill-actions">
            <Button variant="primary" icon="check" onClick={d.markKnown}>I knew it <kbd>K</kbd></Button>
            <Button onClick={d.again}>Not yet <kbd>A</kbd></Button>
          </div>
        </>
      ) : (
        <div className="drill-actions">
          <Button variant="primary" onClick={d.reveal}>Say it out loud, then reveal <kbd>Space</kbd></Button>
        </div>
      )}
    </article>
  );
}
