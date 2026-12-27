import type { ReactNode } from 'react';
import { Meter } from '../../../design-system/Meter';
import type { ActivityState } from '../model/types';

function Panel({ title, value, note, rows, unit }: { title: string; value: ReactNode; note: string; rows: { name: string; count: number }[]; unit: string }) {
  const most = Math.max(...rows.map((r) => r.count), 1);
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 sm:p-6">
      <div>
        <h3 className="text-sm font-semibold text-ink-3">{title}</h3>
        <p className="mt-1 font-display text-3xl font-semibold text-ink tabular-nums">{value}</p>
        <p className="text-sm text-ink-3">{note}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.name} className="flex flex-col gap-1.5">
            <span className="flex justify-between gap-3 text-sm"><span className="truncate text-ink-2">{r.name}</span><span className="text-ink-3 tabular-nums">{r.count}</span></span>
            <Meter value={r.count} max={most} label={`${r.name}: ${r.count} ${unit}`} className="h-1.5!" />
          </li>
        ))}
      </ul>
    </section>
  );
}

const SHOWN = 6;

/** What you work on: the topics behind your solved problems, and the projects behind your commits. */
export function Practice({ activity }: { activity: ActivityState }) {
  const { leetcode, codeforces } = activity.stats;
  const repos = new Map<string, number>();
  for (const i of activity.items) if (i.kind === 'change' && i.where) repos.set(i.where, (repos.get(i.where) ?? 0) + 1);
  const projects = [...repos].map(([name, count]) => ({ name: name.split('/').at(-1)!, count })).sort((a, b) => b.count - a.count);
  const commits = projects.reduce((n, p) => n + p.count, 0);
  if (!leetcode?.solved && !codeforces?.solved && !commits) return null;
  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      {leetcode?.solved && <Panel title="LeetCode" value={`${leetcode.solved.total} solved`} note={`${leetcode.solved.easy} easy, ${leetcode.solved.medium} medium, ${leetcode.solved.hard} hard. Your topics:`} unit="solved" rows={(leetcode.topics ?? []).slice(0, SHOWN)} />}
      {codeforces?.solved && <Panel title="Codeforces" value={`${codeforces.solved.total} solved`} note={codeforces.rating ? `Rating ${codeforces.rating}. Your topics:` : 'Not rated yet. Your topics:'} unit="solved" rows={(codeforces.topics ?? []).slice(0, SHOWN)} />}
      {commits > 0 && <Panel title="GitHub" value={`${commits} public commits`} note="Where they went:" unit="commits" rows={projects.slice(0, SHOWN)} />}
    </div>
  );
}
