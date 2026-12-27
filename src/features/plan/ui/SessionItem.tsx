import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../design-system/Badge';
import { Button } from '../../../design-system/Button';
import { useHotkey } from '../../../shared/hooks/useHotkey';
import { useInterval } from '../../../shared/hooks/useInterval';
import { cx } from '../../../shared/lib/cx';
import { LEVELS } from '../../dsa/progress/levels';
import type { Rating } from '../../dsa/progress/types';
import { Markdown } from '../../system-design/docs/Markdown';
import type { PlanItem } from '../model/types';
import { LevelButtons } from './LevelButtons';

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

/** What to do before looking, by kind of item. */
function task(item: PlanItem, full: boolean): string {
  if (item.kind === 'problem') return full ? 'Solve it in full, here or on LeetCode, then come back and rate it.' : 'Say the approach, the time and space complexity, and one edge case.';
  if (item.kind === 'system') return 'Draw the design on the canvas. For each choice, say what you rejected and why.';
  if (item.kind === 'topic') return 'Explain it aloud from memory, with one trade-off. Then open the page and check.';
  return 'Answer aloud, as you would in the interview.';
}

type Props = { item: PlanItem; minutes: number; onRate: (r: Rating) => void; onLater?: () => void };

/** One item: answer first, then check, then say honestly how it went. Going over time is shown, never punished. */
export function SessionItem({ item, minutes, onRate, onLater }: Props) {
  const [shown, setShown] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [sec, setSec] = useState(0);
  useInterval(() => setSec(Math.floor((Date.now() - startedAt) / 1000)), 1000);
  // Each item starts at the top, however long the last answer was. Braces matter: newer browsers return a promise
  // from scroll calls, and an effect that returns anything but a function crashes the page.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const over = sec - minutes * 60;
  useHotkey(' ', (e) => (e.preventDefault(), setShown(true)), !shown && !!item.answer);
  useHotkey('1', () => onRate(LEVELS[0].r));
  useHotkey('2', () => onRate(LEVELS[1].r));
  useHotkey('3', () => onRate(LEVELS[2].r));
  useHotkey('4', () => onRate(LEVELS[3].r));

  return (
    <article className="flex flex-col gap-7">
      <div className="flex items-center justify-between gap-3">
        <Badge>{item.subtitle}</Badge>
        <span className={cx('text-sm tabular-nums', over > 0 ? 'text-danger' : 'text-ink-3')}>{over > 0 ? `${clock(over)} over` : `${clock(sec)} of ${minutes} min`}</span>
      </div>
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">{item.title}</h1>
        <p className="text-ink-3">{task(item, minutes > item.minutes)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {item.answer && !shown && <Button variant="primary" onClick={() => setShown(true)}>Check the answer</Button>}
        <Link to={item.to} target={item.to.startsWith('/') ? undefined : '_blank'} className="rounded-full border border-line-strong px-4 py-2 text-sm font-medium text-ink no-underline hover:bg-fill">
          {item.kind === 'problem' ? 'Open the problem' : 'Open the page'}
        </Link>
        {onLater && <Button variant="ghost" onClick={onLater}>Later</Button>}
      </div>
      {shown && (
        <div className="rounded-lg border border-line bg-surface p-6">
          <Markdown>{item.answer}</Markdown>
        </div>
      )}
      <section className="flex flex-col gap-3 border-t border-line pt-6">
        <h2 className="font-semibold text-ink">How did it go?</h2>
        <LevelButtons keys label="How did it go?" onPick={onRate} />
      </section>
    </article>
  );
}
