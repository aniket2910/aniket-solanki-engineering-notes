import { Button } from '../../../design-system/Button';
import { TextInput } from '../../../design-system/form/Field';
import { Icon } from '../../../design-system/Icon';
import { IconButton } from '../../../design-system/IconButton';
import type { ProfileLink } from '../../tracker/model/journalTypes';
import { labelFor } from '../model/links';

type Props = { value: ProfileLink[]; onChange: (links: ProfileLink[]) => void };

/** Each link as the text the resume shows (“GitHub”) and the address it opens. */
export function LinksField({ value, onChange }: Props) {
  const set = (i: number, patch: Partial<ProfileLink>) => onChange(value.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <div className="flex flex-col gap-2">
      {value.map((l, i) => (
        <div key={i} className="grid grid-cols-[8rem_1fr_auto] items-center gap-2">
          <TextInput aria-label={`Link ${i + 1} text`} value={l.label} placeholder="GitHub" onChange={(e) => set(i, { label: e.target.value })} />
          <TextInput
            aria-label={`Link ${i + 1} address`}
            value={l.url}
            placeholder="github.com/you"
            onChange={(e) => set(i, { url: e.target.value })}
            onBlur={() => !l.label.trim() && l.url.trim() && set(i, { label: labelFor(l.url) })}
          />
          <IconButton icon="trash" label={`Remove link ${i + 1}`} small onClick={() => onChange(value.filter((_, j) => j !== i))} />
        </div>
      ))}
      <Button small variant="ghost" className="self-start" onClick={() => onChange([...value, { label: '', url: '' }])}>
        <Icon name="plus" size={13} />
        Add a link
      </Button>
    </div>
  );
}
