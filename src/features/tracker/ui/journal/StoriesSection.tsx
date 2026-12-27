import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { EmptyState } from '../../../../design-system/EmptyState';
import { Icon } from '../../../../design-system/Icon';
import { removeStory, saveStory, storyFrom } from '../../model/journal';
import { ROUND_KIND } from '../../model/rounds';
import type { Story, TrackerData } from '../../model/types';
import { apply } from '../../store/useTracker';
import { EditDrawer, type Editing } from './EditDrawer';
import { StoryCard } from './StoryCard';
import { StoryFields } from './StoryFields';

/** "Company · Round" for each round id, so a story shows where it was told. */
function roundNames(data: TrackerData) {
  const names = new Map<string, string>();
  for (const app of data.applications) for (const r of app.rounds) names.set(r.id, `${app.company} · ${ROUND_KIND[r.kind]}`);
  return names;
}

/** Your interview stories. The ones told least come first, so they get rehearsed. */
export function StoriesSection({ data }: { data: TrackerData }) {
  const [editing, setEditing] = useState<Editing<Story>>(null);
  const names = roundNames(data);
  const list = [...data.stories].sort((a, b) => a.roundIds.length - b.roundIds.length || a.title.localeCompare(b.title));

  const remove = (s: Story) => {
    if (window.confirm(`Delete the story “${s.title}”?`)) apply(removeStory(s.id), `Deleted the story “${s.title}”`);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-ink-3">
          Five or six good stories cover most behavioural rounds. Tag each with the questions it answers, and mark the rounds where you told it.
        </p>
        <Button variant="primary" onClick={() => setEditing({ item: storyFrom(), isNew: true })}>
          <Icon name="plus" size={15} />
          Story
        </Button>
      </div>
      {list.length ? (
        <ul className="flex flex-col gap-3">
          {list.map((s) => (
            <StoryCard
              key={s.id}
              story={s}
              basedOn={data.accomplishments.find((a) => a.id === s.accomplishmentId)?.title}
              toldIn={s.roundIds.map((id) => names.get(id)).filter((n): n is string => !!n)}
              onEdit={() => setEditing({ item: s, isNew: false })}
              onRemove={() => remove(s)}
            />
          ))}
        </ul>
      ) : (
        <EmptyState icon="chat" title="No stories yet">
          Start from an accomplishment (its “Make a story” button fills in the STAR parts), or write one from scratch.
        </EmptyState>
      )}
      <EditDrawer editing={editing} noun="story" valid={(d) => !!d.title.trim()} onSave={(d) => apply(saveStory({ ...d, title: d.title.trim() }))} onClose={() => setEditing(null)}>
        {(d, set) => <StoryFields value={d} accomplishments={data.accomplishments} apps={data.applications} onChange={set} />}
      </EditDrawer>
    </div>
  );
}
