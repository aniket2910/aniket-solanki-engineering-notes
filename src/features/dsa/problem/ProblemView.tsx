import { useEffect, useState } from 'react';
import type { ProblemNote } from '@content/types.ts';
import { BackLink } from '../blocks/BackLink';
import { Locked } from '../blocks/Locked';
import { ModeSwitch } from '../blocks/ModeSwitch';
import { Pager } from '../blocks/Pager';
import { RateBar } from '../blocks/RateBar';
import { allItems, dsaPath, findItem, pageId } from '../data';
import { useMode } from '../mode';
import { logRead, markPeeked } from '../progress/actions';
import { useProgress } from '../progress/store';
import { Workbench } from '../workbench/Workbench';
import { HintsSection } from './HintsSection';
import { InterviewSection } from './InterviewSection';
import { PredictSection } from './PredictSection';
import { ProblemHeader } from './ProblemHeader';
import { SolutionSection } from './SolutionSection';
import { UnderstandSection } from './UnderstandSection';

const neighbour = (i: number) => allItems[i] && { to: dsaPath.problem(allItems[i].slug), label: allItems[i].title };

/** A problem page: notes on the left, the editor on the right (stacked on small screens). */
export function ProblemView({ note }: { note: ProblemNote }) {
  const item = findItem(note.slug)!;
  const id = pageId.problem(note.slug);
  const revise = useMode() === 'revise';
  const solved = !!useProgress().items[id]?.solved;
  const [revealed, setRevealed] = useState(false);
  const open = revise || revealed;
  const index = allItems.findIndex((i) => i.slug === note.slug);
  const reveal = () => (setRevealed(true), markPeeked(id));

  useEffect(() => logRead(id), [id]);

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <article className="flex min-w-0 flex-col gap-10">
        <div className="flex items-center justify-between gap-4">
          <BackLink to={dsaPath.home} label={item.section.title} />
          <ModeSwitch />
        </div>
        <ProblemHeader item={item} note={note} solved={solved} />
        <UnderstandSection note={note} />
        <PredictSection note={note} revise={revise} />
        <HintsSection hints={note.hints} revise={revise} />
        {open ? (
          <>
            <SolutionSection note={note} />
            <InterviewSection note={note} />
          </>
        ) : (
          <Locked onReveal={reveal} />
        )}
        <RateBar id={id} />
        <Pager prev={neighbour(index - 1)} next={neighbour(index + 1)} />
      </article>
      <Workbench note={note} item={item} id={id} revealed={open} onReveal={reveal} />
    </div>
  );
}
