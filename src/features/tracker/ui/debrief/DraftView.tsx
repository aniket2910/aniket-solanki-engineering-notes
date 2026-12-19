import { Badge } from '../../../../design-system/Badge';
import type { DebriefDraft } from '../../model/debriefChat';
import { duration } from '../../model/roundPlan';
import { ROUND_KIND, TOPIC, WENT } from '../../model/rounds';
import { shortDate } from '../options';

const TONE = { strong: 'accent', ok: 'neutral', weak: 'danger' } as const;

function Line({ label, text }: { label: string; text?: string }) {
  return (
    <div className="flex gap-3 text-sm">
      <span className="w-24 shrink-0 text-xs text-ink-4">{label}</span>
      <span className={text ? 'text-ink-2' : 'text-ink-4'}>{text || 'Not said yet'}</span>
    </div>
  );
}

/** What the debrief has gathered so far, laid out the way the round will be saved. */
export function DraftView({ draft: d }: { draft: DebriefDraft }) {
  return (
    <div className="flex flex-col gap-2 rounded-m bg-fill px-4 py-3">
      <Line label="Round" text={[d.kind && ROUND_KIND[d.kind], d.on && shortDate(d.on)].filter(Boolean).join(' · ')} />
      <Line label="Duration" text={duration(d.minutes, d.plannedMinutes)} />
      <div className="flex gap-3 text-sm">
        <span className="w-24 shrink-0 text-xs text-ink-4">Questions</span>
        {d.questions.length ? (
          <ol className="flex min-w-0 flex-col gap-2">
            {d.questions.map((q, i) => (
              <li key={i} className="flex flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-2 text-ink">
                  {q.text}
                  <Badge tone="faint">{TOPIC[q.topic]}</Badge>
                  {q.went && <Badge tone={TONE[q.went]}>{WENT[q.went]}</Badge>}
                </span>
                <span className="text-xs text-ink-3">{q.answer ? `You answered: ${q.answer}` : 'Your answer: not said yet'}</span>
              </li>
            ))}
          </ol>
        ) : (
          <span className="text-ink-4">Not said yet</span>
        )}
      </div>
      <Line label="Their feedback" text={d.feedback} />
      <Line label="How you feel" text={[d.went && WENT[d.went], d.reflection].filter(Boolean).join('. ')} />
      {d.outcome !== 'pending' && <Line label="Result" text={d.outcome === 'passed' ? 'Passed' : 'Not passed'} />}
    </div>
  );
}
