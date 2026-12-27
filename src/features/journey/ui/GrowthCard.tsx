import { useState } from 'react';
import { IconButton } from '../../../design-system/IconButton';
import { Segmented } from '../../../design-system/Segmented';
import { countText } from '../../activity/model/merge';
import type { Site } from '../../activity/model/types';
import { clamp, dayOf, isoOf, zoom, type Span } from '../model/line';
import { shownIn, type Value } from '../model/series';
import type { Journey } from '../useJourney';
import { Change } from './Change';
import { GrowthLine } from './GrowthLine';
import { shortDay } from './when';

const RANGES = [{ value: '1m', label: '1M', days: 30 }, { value: '3m', label: '3M', days: 91 }, { value: '1y', label: '1Y', days: 365 }, { value: '5y', label: '5Y', days: 1826 }, { value: 'all', label: 'All', days: Infinity }];

type Props = { j: Journey; full: Span; span: Span; set: (next: (s: Span) => Span) => void; glide: (s: Span) => void; picked?: string; onPick: (day?: string) => void };

/** Your value today, how it moved in the time shown, and the line. Pointing at a day shows that day. */
export function GrowthCard({ j: { values, points, days }, full, span, set, glide, picked, onPick }: Props) {
  const [hover, setHover] = useState<Value>();
  const pick = picked ? values[dayOf(picked) - values[0].day] : undefined;
  const active = hover ?? pick;
  const last = values.at(-1)!;
  const now = active ?? last;
  const shown = shownIn(values, span);
  const start = shown[0]?.value ?? 0;
  const moved = (shown.at(-1)?.value ?? 0) - start;
  const spanOf = (n: number) => clamp({ from: full.to - n, to: full.to }, full);
  const range = [...RANGES].reverse().find((r) => Math.abs(spanOf(r.days).from - span.from) < 1 && Math.abs(span.to - full.to) < 1)?.value ?? '';
  const by = (factor: number) => glide(zoom(span, factor, pick && pick.day > span.from && pick.day < span.to ? pick.day : (span.from + span.to) / 2, full));
  const iso = isoOf(now.day);
  const did = [...points.filter((p) => p.on === iso && p.kind !== 'study').map((p) => p.title), ...Object.entries(days[iso]?.counts ?? {}).map(([place, n]) => countText(place as Site | 'app', n))];

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 sm:p-6">
      <div className="flex min-h-26 flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0" aria-live="polite">
          <p className="font-display text-5xl font-semibold text-ink tabular-nums">{now.value}</p>
          {active ? (
            <p className="mt-1 text-sm text-ink-3"><Change by={active.change} /> on {shortDay(iso)}<span className="block truncate">{did.join(' · ') || 'A quiet day'}</span></p>
          ) : (
            <p className="mt-1 text-sm text-ink-3"><Change by={moved} from={start} /> in the time shown<span className="block">{last.earned} earned + {last.form} form</span></p>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Segmented id="journey-range" label="Time shown" value={range} options={RANGES} onChange={(v) => glide(spanOf(RANGES.find((r) => r.value === v)!.days))} />
          <span className="hidden sm:flex">
            <IconButton icon="plus" label="Zoom in" onClick={() => by(0.5)} />
            <IconButton icon="minus" label="Zoom out" onClick={() => by(2)} />
          </span>
        </div>
      </div>
      <GrowthLine values={values} points={points} span={span} full={full} active={active} up={moved >= 0} set={set} onHover={setHover} onPick={(v) => onPick(v && isoOf(v.day))} onZoom={by} />
      <details className="text-sm text-ink-3">
        <summary className="cursor-pointer">What the number means</summary>
        <p className="mt-2 max-w-2xl">
          <strong>Earned</strong> grows with education, roles, wins and active days, and never goes down. <strong>Form</strong> runs from 0 to 100 and shows how active your last weeks were: a busy day lifts it, and ten quiet days in a row halve it. So the line climbs over the years and moves every day. It only compares you with your own past. Drag to move through time, pinch or hold ⌘/Ctrl and scroll to zoom, and press a day to open it.
        </p>
      </details>
    </section>
  );
}
