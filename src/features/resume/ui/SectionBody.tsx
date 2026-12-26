import { Button } from '../../../design-system/Button';
import { Check } from '../../../design-system/form/Check';
import { TextArea } from '../../../design-system/form/Field';
import { Icon } from '../../../design-system/Icon';
import { Sortable } from '../../../design-system/Sortable';
import { entry, inOrder, line, patchIn, without } from '../model/sections';
import type { Entry, Section } from '../model/types';
import { EntryEditor } from './EntryEditor';
import { LineList } from './LineList';

export type SavedLines = { work: string[]; lines: string[] };
type Props = { value: Section; saved: SavedLines; onChange: (patch: Partial<Section>) => void };

/** The content of one section, by its kind: a paragraph, jobs or projects, or a list of lines. */
export function SectionBody({ value: s, saved, onChange }: Props) {
  if (s.kind === 'text') return <TextArea aria-label={s.heading} className="min-h-28" value={s.text} onChange={(e) => onChange({ text: e.target.value.replace(/\n/g, ' ') })} />;

  if (s.kind === 'lines')
    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-4">
          <Check label="Dots" checked={s.dots} onChange={(dots) => onChange({ dots })} />
          <Check label="Bold the part before “:” or “|”" checked={s.boldLead} onChange={(boldLead) => onChange({ boldLead })} />
        </div>
        <LineList lines={s.lines} onChange={(lines) => onChange({ lines })} noun="line" placeholder="Write one line" saved={saved.lines} />
      </div>
    );

  const remove = (e: Entry) => {
    const written = e.title.trim() || e.bullets.some((b) => b.text.trim());
    if (!written || window.confirm(`Delete “${e.title || 'this entry'}” from this resume?`)) onChange({ entries: without(s.entries, e.id) });
  };
  return (
    <div className="flex flex-col gap-3">
      <Sortable items={s.entries.map((e) => e.id)} onReorder={(ids) => onChange({ entries: inOrder(s.entries, ids) })} label={`${s.heading} in order`} name={(id) => s.entries.find((e) => e.id === id)?.title || 'entry'} className="gap-3">
        {(id, handle) => {
          const e = s.entries.find((x) => x.id === id);
          return e ? <EntryEditor value={e} handle={handle} saved={saved.work} onChange={(patch) => onChange({ entries: patchIn(s.entries, id, patch) })} onDelete={() => remove(e)} /> : null;
        }}
      </Sortable>
      <Button small className="self-start" onClick={() => onChange({ entries: [entry({ bullets: [line()] }), ...s.entries] })}>
        <Icon name="plus" size={12} />
        Add to {s.heading || 'this section'}
      </Button>
    </div>
  );
}
