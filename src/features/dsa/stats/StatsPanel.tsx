import { Link } from 'react-router-dom';
import { allItems, dsaPath, pageId } from '../data';
import { isDue } from '../progress/actions';
import { useActiveLog } from '../../activity/useDays';
import { streaks } from '../progress/dates';
import { useProgress } from '../progress/store';
import { BackupButtons } from './BackupButtons';
import { Heatmap } from './Heatmap';

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="flex flex-col">
      <span className="font-display text-2xl font-semibold text-ink tabular-nums">{value}</span>
      <span className="text-xs text-ink-4">{label}</span>
    </div>
  );
}

/** Streak, what is due, and a year of activity. */
export function StatsPanel() {
  const progress = useProgress();
  const { current, longest } = streaks(useActiveLog());
  const items = Object.entries(progress.items).filter(([id]) => id.startsWith('dsa:')); // the study plan rates every subject
  const due = allItems.filter((i) => isDue(progress.items[pageId.problem(i.slug)]));
  return (
    <section className="flex flex-col gap-6 rounded-lg border border-line bg-surface p-6">
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        <Stat value={current} label={`day streak · best ${longest}`} />
        <Stat value={due.length} label="due today" />
        <Stat value={items.filter(([, p]) => p.solved).length} label="solved in the editor" />
        <Stat value={items.filter(([, p]) => p.reviews).length} label="pages revised" />
      </div>
      {due.length > 0 && (
        <p className="text-sm text-ink-3">
          Up next:{' '}
          {due.slice(0, 4).map((i, k) => (
            <span key={i.slug}>
              {k > 0 && ' · '}
              <Link to={dsaPath.problem(i.slug)}>{i.title}</Link>
            </span>
          ))}
        </p>
      )}
      <Heatmap days={progress.days} />
      <BackupButtons />
    </section>
  );
}
