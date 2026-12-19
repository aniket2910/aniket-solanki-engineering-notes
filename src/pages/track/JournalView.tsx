import { useState } from 'react';
import { Segmented } from '../../design-system/Segmented';
import { useTracker } from '../../features/tracker/store/useTracker';
import { useTrackView } from '../../features/tracker/store/useTrackView';
import { AccomplishmentsSection } from '../../features/tracker/ui/journal/AccomplishmentsSection';
import { RolesSection } from '../../features/tracker/ui/journal/RolesSection';
import { StoriesSection } from '../../features/tracker/ui/journal/StoriesSection';

type Part = 'wins' | 'roles' | 'stories';

const PARTS: { value: Part; label: string }[] = [
  { value: 'wins', label: 'Accomplishments' },
  { value: 'roles', label: 'Roles' },
  { value: 'stories', label: 'Stories' },
];

/** The career journal: the year's wins, the jobs they came from, and the stories you tell about them. */
export default function JournalView() {
  const { data } = useTracker();
  const { year } = useTrackView();
  const [part, setPart] = useState<Part>('wins');

  return (
    <div className="flex flex-col gap-6">
      <Segmented id="journal" label="Journal section" value={part} options={PARTS} onChange={setPart} />
      {part === 'wins' && <AccomplishmentsSection data={data} year={year} />}
      {part === 'roles' && <RolesSection data={data} />}
      {part === 'stories' && <StoriesSection data={data} />}
    </div>
  );
}
