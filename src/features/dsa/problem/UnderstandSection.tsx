import type { ProblemNote } from '@content/types.ts';
import { Bullets } from '../blocks/Lists';
import { Markdown } from '../blocks/Markdown';
import { NoteSection, SubHeading } from '../blocks/NoteSection';

export function UnderstandSection({ note }: { note: ProblemNote }) {
  return (
    <NoteSection title="The problem" kicker="1 · Understand">
      <Markdown text={note.statement} />
      {note.constraints.length > 0 && (
        <>
          <SubHeading>Constraints</SubHeading>
          <Bullets items={note.constraints} />
        </>
      )}
      <SubHeading>Examples</SubHeading>
      <div className="flex flex-col gap-3">
        {note.examples.map((e, i) => (
          <div key={i} className="flex flex-col gap-1.5 rounded-m border border-line bg-surface p-4 text-sm">
            <div>
              <span className="mr-2 text-xs text-ink-4">Input</span>
              <code>{e.input}</code>
            </div>
            <div>
              <span className="mr-2 text-xs text-ink-4">Output</span>
              <code>{e.output}</code>
            </div>
            {e.explain && (
              <div className="text-ink-3">
                <Markdown text={e.explain} inline />
              </div>
            )}
          </div>
        ))}
      </div>
    </NoteSection>
  );
}
