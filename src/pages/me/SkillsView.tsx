import { useState } from 'react';
import { Button } from '../../design-system/Button';
import { TextInput } from '../../design-system/form/Field';
import { TagInput } from '../../design-system/form/TagInput';
import { Icon } from '../../design-system/Icon';
import { IconButton } from '../../design-system/IconButton';
import { Sortable } from '../../design-system/Sortable';
import { nextLabel, toGroups, toLines, type SkillGroup } from '../../features/me/model/skills';
import { saveProfile } from '../../features/tracker/model/journal';
import { newId } from '../../features/tracker/model/empty';
import { apply, getTracker, useTracker } from '../../features/tracker/store/useTracker';
import { useRestored } from '../../features/tracker/store/undo';
import { useAutosave } from '../../shared/lib/useAutosave';

type Row = SkillGroup & { id: string };
const withIds = (groups: SkillGroup[]): Row[] => groups.map((g) => ({ ...g, id: newId() }));

/**
 * Me → Skills: the one place your skills live, by category, in the order every resume prints them.
 * Drag a group to reorder it; each resume can still pick and order its own groups. Saves as you go.
 */
export default function SkillsView() {
  const { data, restores } = useTracker();
  const stored = () => withIds(toGroups(data.profile.skills));
  const [rows, setRows] = useState<Row[]>(stored);
  useRestored(restores, () => setRows(stored()));
  useAutosave(toLines(rows), (skills) => {
    const d = getTracker().data;
    if (JSON.stringify(d.profile.skills) !== JSON.stringify(skills)) apply(saveProfile({ ...d.profile, skills }));
  }, restores);
  const set = (id: string, patch: Partial<SkillGroup>) => setRows(rows.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  const of = (id: string) => rows.find((g) => g.id === id)!;

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <p className="text-sm text-ink-3">
        One group per line of your resume, like “Frontend: React, Next.js, TypeScript”. Drag groups into the order your resumes print them, and keep only what you can defend for three follow-up questions. Changes save
        as you type.
      </p>
      <Sortable items={rows.map((g) => g.id)} onReorder={(ids) => setRows(ids.map(of))} label="Skill groups" name={(id) => of(id).label || 'group'} className="gap-3">
        {(id, handle) => {
          const g = of(id);
          return (
            <div className="flex gap-2 rounded-lg border border-line bg-surface p-3 shadow-s transition-colors hover:border-line-strong">
              <div className="pt-1">{handle}</div>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-center gap-2">
                  <TextInput aria-label="Group name" className="max-w-64 font-medium" value={g.label} placeholder="Category" onChange={(e) => set(id, { label: e.target.value })} />
                  <span className="text-xs text-ink-4">{g.items.length} skills</span>
                  <IconButton icon="trash" label={`Remove ${g.label || 'group'}`} small className="ml-auto" onClick={() => setRows(rows.filter((x) => x.id !== id))} />
                </div>
                <TagInput label={`${g.label || 'Group'} skills`} value={g.items} onChange={(items) => set(id, { items })} placeholder="Type a skill, press Enter" />
              </div>
            </div>
          );
        }}
      </Sortable>
      <Button className="self-start" onClick={() => setRows([...rows, { id: newId(), label: nextLabel(rows), items: [] }])}>
        <Icon name="plus" size={14} />
        Add a group
      </Button>
      <p className="text-xs text-ink-4">A group with no skills is not saved. These fill in every new resume; change or reorder them for one resume in Me → Resume.</p>
    </div>
  );
}
