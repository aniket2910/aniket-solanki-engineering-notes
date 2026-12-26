import { useState } from 'react';
import { Field, Select, TextInput } from '../../../design-system/form/Field';
import { Sortable } from '../../../design-system/Sortable';
import { inOrder, NEW_SECTIONS, patchIn, without } from '../model/sections';
import type { ResumePage, Section } from '../model/types';
import { LinkList } from './LinkList';
import type { SavedLines } from './SectionBody';
import { SectionCard } from './SectionCard';

type Props = { page: ResumePage; saved: SavedLines; onChange: (patch: Partial<ResumePage>) => void };

/** Everything the resume says: the header, then the sections in page order. */
export function ContentPanel({ page, saved, onChange }: Props) {
  const [open, setOpen] = useState<string>();
  const { sections } = page;
  const add = (label: string) => {
    const s = NEW_SECTIONS.find((x) => x.label === label)?.make();
    if (!s) return;
    onChange({ sections: [...sections, s] });
    setOpen(s.id);
  };
  const remove = (s: Section) => window.confirm(`Delete the ${s.heading || 'untitled'} section from this resume? To keep it for later, hide it instead.`) && onChange({ sections: without(sections, s.id) });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 rounded-m border border-line bg-surface p-3 shadow-s">
        <Field label="Name">
          <TextInput compact value={page.name} onChange={(e) => onChange({ name: e.target.value })} />
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ink-3">Contact line: the text shown, and what it opens</span>
          <LinkList links={page.contact} onChange={(contact) => onChange({ contact })} add="Add to the contact line" plain />
        </div>
      </div>
      <Sortable items={sections.map((s) => s.id)} onReorder={(ids) => onChange({ sections: inOrder(sections, ids) })} label="Sections in page order" name={(id) => sections.find((s) => s.id === id)?.heading || 'section'} className="gap-2">
        {(id, handle) => {
          const s = sections.find((x) => x.id === id);
          return s ? (
            <SectionCard
              value={s}
              open={open === id}
              handle={handle}
              saved={saved}
              onToggle={() => setOpen(open === id ? undefined : id)}
              onChange={(patch) => onChange({ sections: patchIn(sections, id, patch) })}
              onDelete={() => remove(s)}
            />
          ) : null;
        }}
      </Sortable>
      <Select aria-label="Add a section" placeholder="+ Add a section" value="" options={NEW_SECTIONS.map((x) => ({ value: x.label, label: x.label }))} onChange={add} />
    </div>
  );
}
