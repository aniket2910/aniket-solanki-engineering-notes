import type { Accomplishment } from '../../tracker/model/journalTypes';
import { MEDAL_LEVELS, medals, type Medal } from '../model/medals';
import { QUALITY } from '../model/qualities';
import { MedalArt } from './MedalArt';

function MedalCard({ medal, onEdit }: { medal: Medal; onEdit: (id: string) => void }) {
  const { quality, level, proofs, needs } = medal;
  const next = MEDAL_LEVELS[level + 1];
  return (
    <li className="flex flex-col gap-4 rounded-m border border-line bg-surface p-5">
      <div className="flex items-center gap-4">
        <MedalArt quality={quality} level={level} />
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-ink">{QUALITY[quality].label}</h3>
          <p className={level ? 'font-medium text-accent' : 'text-ink-4'}>{MEDAL_LEVELS[level].label}</p>
        </div>
      </div>
      <p className="text-sm text-ink-3">{QUALITY[quality].means}</p>
      <p className="mt-auto text-sm text-ink-2">{next ? <>Next, <strong>{next.label}</strong>: {needs.join(', and ')}.</> : 'The top level. Keep adding proof.'}</p>
      {proofs.length > 0 && (
        <details className="border-t border-line pt-3 text-sm">
          <summary className="cursor-pointer text-ink-3">{proofs.length} proof{proofs.length === 1 ? '' : 's'}</summary>
          <ul className="mt-2 flex flex-col gap-1.5">
            {proofs.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => onEdit(p.id)} className="cursor-pointer text-left text-ink hover:underline">{p.title}</button> <span className="text-ink-4">{p.year}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

/** Five medals, each earned with proof rather than by rating yourself. */
export function Medals({ entries, onEdit }: { entries: Accomplishment[]; onEdit: (id: string) => void }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {medals(entries).map((m) => <MedalCard key={m.quality} medal={m} onEdit={onEdit} />)}
    </ul>
  );
}
