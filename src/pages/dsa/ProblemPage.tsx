import { useParams } from 'react-router-dom';
import { BackLink } from '../../features/dsa/blocks/BackLink';
import { NoteTitle, ReadingColumn } from '../../features/dsa/blocks/ReadingColumn';
import { dsaPath, findItem, notes, practiceSite } from '../../features/dsa/data';
import { ProblemView } from '../../features/dsa/problem/ProblemView';
import NotFoundPage from '../NotFoundPage';

export default function ProblemPage() {
  const slug = useParams().slug ?? '';
  const item = findItem(slug);
  const note = notes[slug];
  if (!item) return <NotFoundPage />;
  // Remount per problem so hints, reveals and the editor reset when you move on.
  if (note) return <ProblemView key={slug} note={note} />;

  return (
    <ReadingColumn>
      <BackLink to={dsaPath.home} label={item.section.title} />
      <NoteTitle
        kicker="Notes coming"
        title={item.title}
        lead={
          <>
            Revision notes for this problem are on the way. Practise it on{' '}
            <a href={item.link} target="_blank" rel="noreferrer">
              {practiceSite(item.link)}
            </a>{' '}
            for now.
          </>
        }
      />
    </ReadingColumn>
  );
}
