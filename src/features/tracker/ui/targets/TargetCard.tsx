import { IconButton } from '../../../../design-system/IconButton';
import { assessFit } from '../../model/fit';
import type { Application, Fit, Target } from '../../model/types';
import { range } from '../options';

type Props = { target: Target; apps: Application[]; onEdit: () => void; onRemove: () => void };

const FITS: { fit: Fit; label: string; dot: string }[] = [
  { fit: 'strong', label: 'strong', dot: 'bg-accent' },
  { fit: 'borderline', label: 'borderline', dot: 'bg-viz-2' },
  { fit: 'below', label: 'below bar', dot: 'bg-danger' },
];

function Line({ label, items }: { label: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-3 text-sm">
      <dt className="text-ink-4">{label}</dt>
      <dd className="text-ink-2">{items.join(' · ')}</dd>
    </div>
  );
}

/** One target and its criteria at a glance, with how its applications split by fit. */
export function TargetCard({ target: t, apps, onEdit, onRemove }: Props) {
  const mine = apps.filter((a) => a.targetId === t.id);
  const counts = FITS.map((f) => ({ ...f, n: mine.filter((a) => assessFit(t, a).fit === f.fit).length }));
  const pay = range(t.salaryMin, t.salaryIdeal, t.currency);
  return (
    <article className="flex h-full flex-col gap-5 rounded-lg border border-line bg-surface p-6 shadow-s">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-ink">{t.title}</h3>
          <p className="text-sm text-ink-3">
            {mine.length} application{mine.length === 1 ? '' : 's'}
            {pay && ` · ${pay}`}
          </p>
        </div>
        <div className="flex gap-1">
          <IconButton icon="pencil" label={`Edit ${t.title}`} onClick={onEdit} />
          <IconButton icon="trash" label={`Delete ${t.title}`} onClick={onRemove} />
        </div>
      </header>
      <dl className="flex flex-col gap-2">
        <Line label="Where" items={[...t.locations, ...t.workModes]} />
        <Line label="Company" items={t.sizes} />
        <Line label="Stack" items={t.stack} />
        <Line label="Bare minimum" items={t.mustHaves} />
        <Line label="Culture" items={t.cultureWants} />
        <Line label="Deal-breakers" items={t.dealBreakers} />
      </dl>
      {mine.length > 0 && (
        <footer className="mt-auto flex flex-wrap gap-4 border-t border-line pt-4 text-xs text-ink-3">
          {counts.map((c) => (
            <span key={c.fit} className="inline-flex items-center gap-1.5">
              <span className={`size-1.5 rounded-full ${c.dot}`} />
              {c.n} {c.label}
            </span>
          ))}
        </footer>
      )}
    </article>
  );
}
