import type { ProblemNote } from '@content/types.ts';
import { Bullets, Keywords } from '../blocks/Lists';
import { Markdown } from '../blocks/Markdown';
import { NoteSection, SubHeading } from '../blocks/NoteSection';
import { RevealQA } from '../blocks/RevealQA';

export function InterviewSection({ note }: { note: ProblemNote }) {
  const { script, keywords, bonus, mistakes, followUps } = note.interview;
  return (
    <>
      <NoteSection title="Why the complexity matters here" kicker="5 · Complexity">
        <Markdown text={note.complexityTalk} />
      </NoteSection>
      <NoteSection title="Say it in the interview" kicker="6 · Interview">
        <SubHeading>The 60-second answer</SubHeading>
        <div className="rounded-lg bg-accent-soft p-5">
          <Markdown text={script} />
        </div>
        <SubHeading>Keywords the interviewer listens for</SubHeading>
        <Keywords items={keywords} />
        <SubHeading>Bonus points</SubHeading>
        <Bullets items={bonus} tone="good" />
        <SubHeading>Common mistakes</SubHeading>
        <Bullets items={mistakes} tone="bad" />
        <SubHeading>Follow-up questions</SubHeading>
        {followUps.map((f) => (
          <RevealQA key={f.q} item={f} />
        ))}
      </NoteSection>
    </>
  );
}
