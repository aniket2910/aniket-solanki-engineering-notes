import type { ReactNode } from 'react';
import { Field, TextInput } from '../../../design-system/form/Field';
import { IconButton } from '../../../design-system/IconButton';
import type { Entry } from '../model/types';
import { LineList } from './LineList';
import { LinkList } from './LinkList';

type Props = { value: Entry; handle: ReactNode; saved: string[]; onChange: (patch: Partial<Entry>) => void; onDelete: () => void };

/** One job or project: title, company or tagline, dates, links as proof, and its bullets. */
export function EntryEditor({ value: e, handle, saved, onChange, onDelete }: Props) {
  return (
    <div className="flex flex-col gap-3 rounded-m border border-line bg-bg p-3">
      <div className="flex items-center gap-1">
        {handle}
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{e.title || 'New entry'}</span>
        <IconButton icon="trash" label={`Delete ${e.title || 'this entry'}`} small onClick={onDelete} />
      </div>
      <Field label="Title">
        <TextInput compact value={e.title} placeholder="Job title or project name" onChange={(x) => onChange({ title: x.target.value })} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Company, place or tagline">
          <TextInput compact value={e.place} placeholder="Optional" onChange={(x) => onChange({ place: x.target.value })} />
        </Field>
        <Field label="Dates">
          <TextInput compact value={e.dates} placeholder="Jan 2024 - Present" onChange={(x) => onChange({ dates: x.target.value })} />
        </Field>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-ink-3">Links</span>
        <LinkList links={e.links} onChange={(links) => onChange({ links })} add="Add a link" />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-ink-3">Bullets</span>
        <LineList lines={e.bullets} onChange={(bullets) => onChange({ bullets })} noun="bullet" placeholder="What you did, and the result" saved={saved} />
      </div>
    </div>
  );
}
