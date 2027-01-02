import { useMemo, useState } from 'react';
import { Button } from '@/design-system/Button';
import { Range } from '@/design-system/form/Range';
import { cx } from '@/shared/lib/cx';
import { FixList } from './FixList';
import { Result } from './Result';
import { SystemMap } from './SystemMap';
import { TimeChart } from './TimeChart';
import { MODEL, NO_FIXES, type Cause, type Fixes, type Run } from './types';
import { useHerd } from './useHerd';

const CAUSES: { value: Cause; label: string }[] = [
  { value: 'hot', label: 'One hot item expires' },
  { value: 'mass', label: 'Many items expire together' },
  { value: 'restart', label: 'The cache restarts' },
];

const waiting = (run: Run) => run.samples.map((s) => s.waiting);
const errors = (run: Run) => run.samples.map((s) => (s.failed * 1000) / MODEL.sample);

/** The simulator: pick a cause, send traffic, watch it break, and switch fixes on. */
export function HerdLab() {
  const lab = useHerd();
  const [hover, setHover] = useState<number>();
  const { run, base, time, chosen } = lab;
  const changed = (Object.keys(NO_FIXES) as (keyof Fixes)[]).some((k) => lab.fixes[k] !== NO_FIXES[k]);
  const lines = useMemo(() => ({ waiting: waiting(run), errors: errors(run), wasWaiting: waiting(base), wasErrors: errors(base) }), [run, base]);
  const at = Math.min(hover ?? time, time);
  const sample = time > 0 ? run.samples[Math.min(run.samples.length - 1, Math.floor(at / MODEL.sample))] : undefined;
  const chart = { time, hover, onHover: setHover };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <section aria-label="Simulator" className="flex min-w-0 flex-col gap-6 self-start rounded-lg border border-line bg-surface p-5 shadow-s sm:p-6">
        <div role="group" aria-label="What goes wrong" className="flex flex-wrap gap-2">
          {CAUSES.map((c) => (
            <button key={c.value} type="button" aria-pressed={c.value === chosen.cause} onClick={() => lab.setCause(c.value)} className={cx('cursor-pointer rounded-full border px-4 py-1.5 text-sm transition-colors', c.value === chosen.cause ? 'border-accent bg-accent-soft text-ink' : 'border-line-strong text-ink-3 hover:text-ink')}>
              {c.label}
            </button>
          ))}
        </div>
        <SystemMap sample={sample} settings={lab.settings} />
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" onClick={lab.toggle}>{lab.playing ? 'Pause' : lab.ended ? 'Play again' : time ? 'Continue' : 'Send traffic'}</Button>
          <Button onClick={lab.reset}>Reset</Button>
          <div className="min-w-48 flex-1">
            <Range label="Time" value={time} min={0} max={MODEL.length} step={MODEL.sample} show={`${(time / 1000).toFixed(1)} s`} onChange={lab.seek} />
          </div>
        </div>
        <TimeChart {...chart} title="Queries waiting at the database" unit="queries" tone="viz-2" values={lines.waiting} before={changed ? lines.wasWaiting : undefined} />
        <TimeChart {...chart} title="Page errors" unit="a second" tone="danger" values={lines.errors} before={changed ? lines.wasErrors : undefined} />
        {changed && <p className="flex items-center gap-2 text-xs text-ink-3"><span className="h-0.5 w-5 bg-ink-4" /> The grey line is the same traffic without fixes.</p>}
        {lab.ended ? (
          <Result cause={lab.cause} fixes={lab.fixes} settings={lab.settings} run={run} base={base} changed={changed} />
        ) : (
          <p className="border-t border-line pt-5 text-sm text-ink-3">Play the 30 seconds to the end to see the result.</p>
        )}
      </section>
      <div className="flex min-w-0 flex-col gap-8">
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-ink">Try a fix</h2>
          <FixList fixes={chosen.fixes} onChange={lab.setFix} />
        </section>
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-ink">Change the system</h2>
          <Range label="Traffic" value={chosen.settings.rps} min={500} max={8000} step={500} show={`${chosen.settings.rps.toLocaleString('en-US')} requests a second`} onChange={(rps) => lab.setSetting({ rps })} />
          <Range label="Time to rebuild one item" value={chosen.settings.queryMs} min={40} max={600} step={40} show={`${chosen.settings.queryMs} ms`} onChange={(queryMs) => lab.setSetting({ queryMs })} />
          <Range label="Database connections" value={chosen.settings.connections} min={10} max={200} step={10} show={`${chosen.settings.connections}`} onChange={(connections) => lab.setSetting({ connections })} />
          <Range label="App servers" value={chosen.settings.servers} min={1} max={30} step={1} show={`${chosen.settings.servers}`} onChange={(servers) => lab.setSetting({ servers })} />
        </section>
      </div>
    </div>
  );
}
