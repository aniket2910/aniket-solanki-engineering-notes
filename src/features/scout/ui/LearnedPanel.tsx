import { Button } from '../../../design-system/Button';
import { Icon } from '../../../design-system/Icon';
import { money } from '../../tracker/ui/options';
import type { Assessed } from '../model/assess';
import { accept, ignore, unavoid } from '../model/edits';
import { suggestions } from '../model/learn';
import type { Avoid, Focus } from '../model/types';
import { scoutDoc } from '../store/useScout';

type Props = { rows: Assessed[]; focus: Focus; avoid: Avoid; ignored: string[]; currency: string };

const LABEL: Record<keyof Avoid, (v: string) => string> = { companies: (v) => v, skills: (v) => `Jobs that ask for ${v}`, words: (v) => `"${v}" in the title`, places: (v) => `Jobs in ${v}` };

/** What the jobs you hid have taught Job Scout: suggestions to accept or not, and the rules in use, each easy to undo. */
export function LearnedPanel({ rows, focus, avoid, ignored, currency }: Props) {
  const ideas = suggestions(rows, focus, avoid, ignored, (n) => money(n, currency));
  const rules = (Object.keys(LABEL) as (keyof Avoid)[]).flatMap((key) => avoid[key].map((value) => ({ key, value })));
  if (!ideas.length && !rules.length) return null;

  return (
    <section aria-label="Learned from your choices" className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-6 shadow-s">
      <h2 className="font-semibold text-ink">Learned from your choices</h2>
      {ideas.length > 0 && (
        <ul className="flex flex-col gap-3">
          {ideas.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="mr-auto text-ink-2">
                {s.because} <span className="text-ink-4">{s.moves ? `This would move ${s.moves} job${s.moves === 1 ? '' : 's'} out of your main list.` : 'No job in your main list would move.'}</span>
              </span>
              <Button small onClick={() => scoutDoc.update(accept(s.change, focus))}>
                {s.action}
              </Button>
              <Button small variant="ghost" onClick={() => scoutDoc.update(ignore(s.id))}>
                No thanks
              </Button>
            </li>
          ))}
        </ul>
      )}
      {rules.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-ink-3">You avoid these. Such jobs go to Other matches, and a web search is told to skip them.</p>
          <ul className="flex flex-wrap gap-1.5">
            {rules.map(({ key, value }) => (
              <li key={`${key}:${value}`} className="inline-flex items-center gap-1.5 rounded-full bg-fill py-1 pr-1.5 pl-3 text-xs text-ink-2">
                {LABEL[key](value)}
                <button type="button" aria-label={`Stop avoiding ${value}`} onClick={() => scoutDoc.update(unavoid(key, value))} className="cursor-pointer rounded-full p-0.5 text-ink-4 hover:text-ink">
                  <Icon name="close" size={12} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
