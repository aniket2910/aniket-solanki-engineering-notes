import { rate } from '../progress/actions';
import { LEVELS } from '../progress/levels';
import { useProgress } from '../progress/store';
import { cx } from '../../../shared/lib/cx';

/** "How well did you know it?" schedules the next revision of this page. */
export function RateBar({ id }: { id: string }) {
  const p = useProgress().items[id];
  return (
    <section className="flex flex-col gap-4 rounded-lg bg-fill p-6">
      <div>
        <h3 className="font-semibold text-ink">How well did you know it?</h3>
        <p className="text-sm text-ink-3">
          {p?.dueDay ? `Revised ${p.reviews}× · next revision ${p.dueDay}` : 'Your answer schedules when this page comes back.'}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {LEVELS.map((o) => (
          <button
            key={o.r}
            type="button"
            onClick={() => rate(id, o.r)}
            className={cx(
              'flex cursor-pointer flex-col rounded-m border bg-surface px-4 py-3 text-left transition duration-150 hover:border-line-strong active:scale-[0.98]',
              p?.last === o.r ? 'border-accent' : 'border-line',
            )}
          >
            <span className="text-sm font-medium text-ink">{o.label}</span>
            <span className="text-xs text-ink-4">{o.means} · {o.next}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
