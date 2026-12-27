import type { ProblemNote } from '@content/types.ts';
import { Badge } from '../../../design-system/Badge';
import { Markdown } from '../blocks/Markdown';
import { NoteSection } from '../blocks/NoteSection';
import { CodeEditor } from '../workbench/CodeEditor';
import { cx } from '../../../shared/lib/cx';

/** Brute force first, optimal last, each with its complexity and the reason for it. */
export function SolutionSection({ note }: { note: ProblemNote }) {
  const last = note.approaches.length - 1;
  return (
    <NoteSection title="Approaches" kicker="4 · Solution">
      {note.approaches.map((a, i) => (
        <div key={a.name} className={cx('flex flex-col gap-3 rounded-lg border p-5', i === last ? 'border-accent/40' : 'border-line')}>
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-ink">
              <span className="text-ink-4">{i + 1}.</span> <Markdown text={a.name} inline />
            </h3>
            {i === last && <Badge tone="accent">Optimal</Badge>}
          </div>
          <Markdown text={a.idea} />
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <span>
              <span className="text-ink-4">Time</span> <strong className="text-ink">{a.complexity.time}</strong>
            </span>
            <span>
              <span className="text-ink-4">Space</span> <strong className="text-ink">{a.complexity.space}</strong>
            </span>
          </div>
          <p className="text-sm text-ink-3">
            <Markdown text={a.complexity.why} inline />
          </p>
          <CodeEditor value={a.code} readOnly minHeight="0" />
        </div>
      ))}
    </NoteSection>
  );
}
