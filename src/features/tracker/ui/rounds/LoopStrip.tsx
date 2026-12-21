import { Icon } from '../../../../design-system/Icon';
import { cx } from '../../../../shared/lib/cx';
import type { RoundStep } from '../../model/roundSteps';
import { shortDate } from '../options';

const TONE = { passed: 'text-accent', failed: 'text-danger', done: 'text-ink-4', scheduled: 'text-viz-2', upcoming: 'text-ink-4' } as const;
const LABEL = { passed: 'Passed', failed: 'Not passed', done: 'Done', scheduled: 'Scheduled', upcoming: 'Ahead' } as const;
const short = (name: string) => name.replace(/\s*\([^)]*\)\s*/g, ' ').trim();

/** The interview loop at a glance on the overview: one card per round; a click opens it in the Rounds tab. */
export function LoopStrip({ steps, onOpen }: { steps: RoundStep[]; onOpen: (key: string) => void }) {
  if (!steps.length) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-ink">Interview loop</h2>
      <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.key}>
            <button type="button" onClick={() => onOpen(s.key)} className="group flex h-full w-full cursor-pointer flex-col gap-1 rounded-m border border-line bg-surface px-3.5 py-3 text-left transition-colors hover:border-line-strong hover:bg-fill/50">
              <span className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-ink-4">Stage {i + 1}</span>
                <span className={cx('font-medium', TONE[s.state])}>
                  {LABEL[s.state]}
                  {s.round && ` · ${shortDate(s.round.on)}`}
                </span>
              </span>
              <span className="line-clamp-2 text-sm font-medium text-ink">{short(s.name)}</span>
              <span className="mt-auto flex items-center gap-1 pt-1 text-xs text-ink-4 group-hover:text-accent">
                {s.prep?.questions.length ? `${s.prep.questions.length} reported questions` : s.round ? 'Your notes' : 'Open'}
                <Icon name="arrowRight" size={11} />
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
