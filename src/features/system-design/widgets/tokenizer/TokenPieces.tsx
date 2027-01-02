import { cx } from '@/shared/lib/cx';
import type { Piece } from './tokenize';

const COLORS = ['bg-viz-1/30', 'bg-viz-2/30', 'bg-viz-3/30', 'bg-viz-4/30', 'bg-viz-5/30'];

/** A line break has no shape of its own, so it gets an arrow, and still breaks the line. */
const visible = (text: string) => text.replace(/\r?\n/g, '↵\n');

/** The text (or its token ids) with one colour for each token. */
export function TokenPieces({ pieces, view }: { pieces: Piece[]; view: 'text' | 'ids' }) {
  return (
    <div
      aria-label={view === 'text' ? 'Tokens' : 'Token IDs'}
      className={cx(
        'max-h-80 min-h-20 overflow-y-auto rounded-m bg-bg p-4 font-mono text-ink [font-variant-ligatures:none] ring-1 ring-line',
        view === 'text' ? 'text-base leading-8 break-words whitespace-pre-wrap' : 'flex flex-wrap content-start gap-1.5 text-sm',
      )}
    >
      {pieces.map((p, i) => (
        <span key={i} title={`Token ID ${p.ids.join(', ')}`} className={cx('rounded-sm', view === 'text' ? 'py-1' : 'px-1.5 py-0.5', COLORS[i % COLORS.length])}>
          {view === 'text' ? visible(p.text) : p.ids.join(' ')}
        </span>
      ))}
    </div>
  );
}
