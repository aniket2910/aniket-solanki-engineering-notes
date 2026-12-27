import type { ConceptNote } from '@content/types.ts';
import { Bullets, Keywords } from '../blocks/Lists';
import { Markdown } from '../blocks/Markdown';
import { NoteSection } from '../blocks/NoteSection';
import { RevealQA } from '../blocks/RevealQA';

const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

/** Table of contents, the sections, then the interview layer: keywords, bonus, questions, recap. */
export function ConceptBody({ c, revise }: { c: ConceptNote; revise: boolean }) {
  return (
    <>
      <nav aria-label="On this page" className="flex flex-wrap gap-2">
        {c.sections.map((s, k) => (
          <button key={s.heading} type="button" onClick={() => jump(`s${k}`)} className="cursor-pointer rounded-full bg-fill px-3 py-1 text-xs text-ink-2 transition-colors hover:text-ink">
            {s.heading}
          </button>
        ))}
      </nav>
      {c.sections.map((s, k) => (
        <NoteSection key={s.heading} id={`s${k}`} title={s.heading}>
          <Markdown text={s.body} />
        </NoteSection>
      ))}
      <NoteSection title="Keywords to use" kicker="Interview">
        <Keywords items={c.keywords} />
      </NoteSection>
      <NoteSection title="Bonus points">
        <Bullets items={c.bonus} tone="good" />
      </NoteSection>
      <NoteSection title="Questions you'll be asked" kicker="Say it out loud, then check">
        {c.questions.map((q) => (
          <RevealQA key={q.q} item={q} forceOpen={revise} />
        ))}
      </NoteSection>
      <section className="rounded-lg bg-accent-soft p-6">
        <h3 className="mb-3 font-semibold text-ink">Last look before the interview</h3>
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-ink-2 marker:text-accent">
          {c.recap.map((r) => (
            <li key={r}>
              <Markdown text={r} inline />
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
