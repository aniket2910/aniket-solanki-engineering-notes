import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/design-system/Icon';
import { cx } from '@/shared/lib/cx';
import { MODEL, type Sample, type Settings } from './types';

const PER_SECOND = 1000 / MODEL.sample;
const DOTS = 60;
const show = (n: number) => Math.round(n).toLocaleString('en-US');

type BoxProps = { icon: IconName; name: string; value: string; note: string; bad?: boolean; last?: boolean };

function Box({ icon, name, value, note, bad, last }: BoxProps) {
  return (
    <li className={cx('relative flex flex-col gap-1 rounded-m border bg-bg p-4 transition-colors', bad ? 'border-danger' : 'border-line-strong')}>
      <span className="flex items-center gap-2 text-sm font-medium text-ink-2">
        <Icon name={icon} size={16} className={bad ? 'text-danger' : 'text-ink-4'} />
        {name}
      </span>
      <span className="text-xl font-semibold text-ink tabular-nums">{value}</span>
      <span className="text-xs text-ink-3 tabular-nums">{note}</span>
      {!last && <Icon name="chevronRight" size={16} className="absolute top-1/2 -right-4 hidden -translate-y-1/2 text-ink-4 sm:block" />}
    </li>
  );
}

/** The four parts of the system at one moment, and the line of queries in front of the database. */
export function SystemMap({ sample, settings }: { sample?: Sample; settings: Settings }) {
  const s = sample ?? { requests: 0, hits: 0, waiting: 0, running: 0, failed: 0 };
  const hitRate = s.requests ? Math.floor((s.hits / s.requests) * 100) : 100;
  const each = Math.max(1, Math.ceil(settings.rps / 3 / DOTS / 10) * 10);
  const dots = Math.min(DOTS, Math.ceil(s.waiting / each));
  let line: ReactNode = 'No query is waiting.';
  if (s.waiting) line = `${show(s.waiting)} ${s.waiting === 1 ? 'query waits' : 'queries wait'} for a connection. One dot is about ${each}${s.waiting > DOTS * each ? ', and the line is longer than this box' : ''}.`;
  return (
    <div className="flex flex-col gap-4">
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Box icon="globe" name="Users" value={`${show(s.requests * PER_SECOND)}/s`} note={s.failed ? `${show(s.failed * PER_SECOND)} errors a second` : 'no errors'} bad={s.failed > 0} />
        <Box icon="server" name="App servers" value={`${settings.servers}`} note="share the traffic" />
        <Box icon="bolt" name="Cache" value={`${hitRate}%`} note="answered from the cache" bad={hitRate < 50} />
        <Box icon="database" name="Database" value={`${s.running}/${settings.connections}`} note="connections busy" bad={s.waiting > settings.connections} last />
      </ul>
      <div className="rounded-m bg-fill p-4">
        <div className="flex h-14 flex-wrap content-start gap-1 overflow-hidden sm:h-9" aria-hidden>
          {Array.from({ length: dots }, (_, i) => (
            <span key={i} className="size-2.5 rounded-full bg-viz-2" />
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-3 tabular-nums">{line}</p>
      </div>
    </div>
  );
}
