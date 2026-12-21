import { useState } from 'react';
import { Segmented } from '../../design-system/Segmented';
import { yearsOf } from '../../features/tracker/model/years';
import { useTracker } from '../../features/tracker/store/useTracker';
import { AccomplishmentsSection } from '../../features/tracker/ui/journal/AccomplishmentsSection';
import { RolesSection } from '../../features/tracker/ui/journal/RolesSection';
import { StoriesSection } from '../../features/tracker/ui/journal/StoriesSection';
import { YearSwitch } from '../../features/tracker/ui/layout/YearSwitch';

type Part = 'wins' | 'roles' | 'stories';

const PARTS: { value: Part; label: string }[] = [
  { value: 'wins', label: 'By year' },
  { value: 'roles', label: 'Roles' },
  { value: 'stories', label: 'Stories' },
];

/** Your experience: each year's work and wins, the jobs they came from, and the stories you tell about them. */
export default function ExperienceView() {
  const { data } = useTracker();
  // Opens on the newest year with entries; its own choice, so Track's year switch is left alone.
  const [year, setYear] = useState(() => Math.max(0, ...data.accomplishments.map((a) => a.year)) || new Date().getFullYear());
  const [part, setPart] = useState<Part>('wins');

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented id="experience" label="Experience section" value={part} options={PARTS} onChange={setPart} />
        {part === 'wins' && <YearSwitch years={yearsOf(data)} value={year} onChange={setYear} />}
      </div>
      {part === 'wins' && <AccomplishmentsSection data={data} year={year} />}
      {part === 'roles' && <RolesSection data={data} />}
      {part === 'stories' && <StoriesSection data={data} />}
    </div>
  );
}
