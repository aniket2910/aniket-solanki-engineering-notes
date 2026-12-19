import { cx } from '../../../../shared/lib/cx';
import { ROUND_KIND } from '../../model/rounds';
import type { Application } from '../../model/types';
import { shortDate } from '../options';

type Props = { apps: Application[]; value: string[]; onChange: (ids: string[]) => void };

/** Every logged round, newest first, as a list of checkboxes. */
export function RoundPicker({ apps, value, onChange }: Props) {
  const rounds = apps
    .flatMap((app) => app.rounds.map((round) => ({ app, round })))
    .sort((a, b) => b.round.on.localeCompare(a.round.on));
  if (!rounds.length) return <p className="text-sm text-ink-3">No rounds logged yet. Log one on an application, then mark this story as told there.</p>;

  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  return (
    <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto">
      {rounds.map(({ app, round }) => {
        const on = value.includes(round.id);
        return (
          <li key={round.id}>
            <label className={cx('flex cursor-pointer items-center gap-3 rounded-m px-3 py-2 text-sm transition-colors', on ? 'bg-accent-soft' : 'hover:bg-fill')}>
              <input type="checkbox" checked={on} onChange={() => toggle(round.id)} className="size-4 accent-accent" />
              <span className="w-14 shrink-0 text-xs text-ink-4 tabular-nums">{shortDate(round.on)}</span>
              <span className="truncate text-ink-2">
                {app.company} · {ROUND_KIND[round.kind]}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}
