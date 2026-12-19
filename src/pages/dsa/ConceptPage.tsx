import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { BackLink } from '../../features/dsa/blocks/BackLink';
import { ModeSwitch } from '../../features/dsa/blocks/ModeSwitch';
import { Pager } from '../../features/dsa/blocks/Pager';
import { RateBar } from '../../features/dsa/blocks/RateBar';
import { NoteTitle, ReadingColumn } from '../../features/dsa/blocks/ReadingColumn';
import { ConceptBody } from '../../features/dsa/concept/ConceptBody';
import { conceptNav } from '../../features/dsa/concept/conceptNav';
import { concepts, dsaPath, pageId } from '../../features/dsa/data';
import { useMode } from '../../features/dsa/mode';
import { logRead } from '../../features/dsa/progress/actions';
import NotFoundPage from '../NotFoundPage';

export default function ConceptPage() {
  const c = concepts[useParams().slug ?? ''];
  const mode = useMode();
  useEffect(() => {
    if (c) logRead(pageId.concept(c.slug));
  }, [c]);
  if (!c) return <NotFoundPage />;
  const { prev, next } = conceptNav(c);

  return (
    <ReadingColumn>
      <div className="flex items-center justify-between gap-4">
        <BackLink to={dsaPath.home} label="DSA" />
        <ModeSwitch />
      </div>
      <NoteTitle kicker={`Concept · ${c.minutes} min read`} title={c.title} lead={c.why} />
      <ConceptBody c={c} revise={mode === 'revise'} />
      <RateBar id={pageId.concept(c.slug)} />
      <Pager prev={prev} next={next} />
    </ReadingColumn>
  );
}
