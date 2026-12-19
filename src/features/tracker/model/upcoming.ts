import { ROUND_KIND } from './rounds.ts';
import { STATUS } from './status.ts';
import type { Application } from './types.ts';

export type UpcomingItem = { on: string; time: string; app: Application; label: string; kind: 'round' | 'next' };

/** Rounds still to happen and dated next steps, from today on, soonest first. */
export function upcoming(apps: Application[], today: string, until: string): UpcomingItem[] {
  const inRange = (d?: string) => !!d && d >= today && d <= until;
  const rounds = apps.flatMap((app) =>
    app.rounds
      .filter((r) => r.outcome === 'pending' && inRange(r.on))
      .map((r) => ({ on: r.on, time: r.time, app, label: `${ROUND_KIND[r.kind]}${r.title ? ` · ${r.title}` : ''}`, kind: 'round' as const })),
  );
  const steps = apps
    .filter((app) => !STATUS[app.status].closed && app.nextAction && inRange(app.nextActionOn))
    .map((app) => ({ on: app.nextActionOn as string, time: '', app, label: app.nextAction, kind: 'next' as const }));
  return [...rounds, ...steps].sort((a, b) => `${a.on} ${a.time}`.localeCompare(`${b.on} ${b.time}`));
}

/** Every ISO day of the month that `today` falls in. */
export function monthDays(today: string): string[] {
  const [y, m] = today.split('-').map(Number);
  const days = new Date(y, m, 0).getDate();
  return Array.from({ length: days }, (_, i) => `${today.slice(0, 8)}${String(i + 1).padStart(2, '0')}`);
}
