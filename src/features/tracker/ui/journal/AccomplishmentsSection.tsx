import { useState } from 'react';
import { EmptyState } from '../../../../design-system/EmptyState';
import { Stagger, StaggerItem } from '../../../../design-system/Stagger';
import { confirmed } from '../../../journey/model/qualities';
import { blankAccomplishment, removeAccomplishment, saveAccomplishment, saveStory, storyFrom, toggleStrongest } from '../../model/journal';
import type { Accomplishment, Story, TrackerData } from '../../model/types';
import { apply } from '../../store/useTracker';
import { AddByHand } from '../assistant/AddByHand';
import { AccomplishmentCard } from './AccomplishmentCard';
import { AccomplishmentFields } from './AccomplishmentFields';
import { EditDrawer, type Editing } from './EditDrawer';
import { JournalChat } from './JournalChat';
import { StoryFields } from './StoryFields';

const roleLabel = (data: TrackerData, id?: string) => {
  const r = data.roles.find((x) => x.id === id);
  return r ? `${r.title} · ${r.company}` : undefined;
};

/** The year's accomplishments, strongest first. A star marks the ones a resume should lead with. */
export function AccomplishmentsSection({ data, year }: { data: TrackerData; year: number }) {
  const [editing, setEditing] = useState<Editing<Accomplishment>>(null);
  const [story, setStory] = useState<Editing<Story>>(null);
  const list = data.accomplishments.filter((a) => a.year === year).sort((a, b) => Number(b.strongest) - Number(a.strongest));
  const current = data.roles.find((r) => !r.end);

  const remove = (a: Accomplishment) => {
    if (window.confirm(`Delete “${a.title}”? Stories built on it stay.`)) apply(removeAccomplishment(a.id), `Deleted “${a.title}”`);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-ink-3">
          Write each win down when it happens, with the number: work you did, promotions, bonuses, awards and certifications. Next year's resume and every “tell me about a time” answer start here.
        </p>
        <AddByHand what="Entry" onClick={() => setEditing({ item: blankAccomplishment(year, current?.id), isNew: true })} />
      </div>
      <JournalChat year={year} />
      {list.length ? (
        <Stagger className="grid gap-4 md:grid-cols-2">
          {list.map((a) => (
            <StaggerItem key={a.id}>
              <AccomplishmentCard
                acc={a}
                role={roleLabel(data, a.roleId)}
                stories={data.stories.filter((s) => s.accomplishmentId === a.id).length}
                onStar={() => apply(toggleStrongest(a.id))}
                onEdit={() => setEditing({ item: a, isNew: false })}
                onRemove={() => remove(a)}
                onStory={() => setStory({ item: storyFrom(a), isNew: true })}
              />
            </StaggerItem>
          ))}
        </Stagger>
      ) : (
        <EmptyState icon="star" title={`Nothing written for ${year} yet`}>
          Add what you shipped, fixed or led this year, even the small things. In a year you will not remember the numbers.
        </EmptyState>
      )}
      <EditDrawer editing={editing} noun="accomplishment" valid={(d) => !!d.title.trim()} onSave={(d) => apply(saveAccomplishment({ ...confirmed(d), title: d.title.trim() }))} onClose={() => setEditing(null)}>
        {(d, set) => <AccomplishmentFields value={d} roles={data.roles} onChange={set} />}
      </EditDrawer>
      <EditDrawer editing={story} noun="story" valid={(d) => !!d.title.trim()} onSave={(d) => apply(saveStory({ ...d, title: d.title.trim() }))} onClose={() => setStory(null)}>
        {(d, set) => <StoryFields value={d} accomplishments={data.accomplishments} apps={data.applications} onChange={set} />}
      </EditDrawer>
    </div>
  );
}
