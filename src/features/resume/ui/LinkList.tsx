import { Button } from '../../../design-system/Button';
import { TextInput } from '../../../design-system/form/Field';
import { Icon } from '../../../design-system/Icon';
import { IconButton } from '../../../design-system/IconButton';
import { Sortable } from '../../../design-system/Sortable';
import { hrefFor, inOrder, patchIn, textLink, without } from '../model/sections';
import type { TextLink } from '../model/types';

type Props = { links: TextLink[]; onChange: (next: TextLink[]) => void; add: string; plain?: boolean };

/** Links as two boxes: the text people see, and the address it opens. `plain` allows text with no address. */
export function LinkList({ links, onChange, add, plain }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <Sortable items={links.map((l) => l.id)} onReorder={(ids) => onChange(inOrder(links, ids))} label="Links in order" name={(id) => links.find((l) => l.id === id)?.text || 'link'}>
        {(id, handle) => {
          const l = links.find((x) => x.id === id);
          if (!l) return null;
          return (
            <div className="flex items-center gap-1">
              {handle}
              <TextInput compact className="w-2/5" aria-label="Text shown" value={l.text} placeholder="Text, like GitHub" onChange={(e) => onChange(patchIn(links, id, { text: e.target.value }))} />
              <TextInput
                compact
                className="w-3/5"
                aria-label={`Address “${l.text}” opens`}
                aria-invalid={!!l.href.trim() && !hrefFor(l.href)}
                value={l.href}
                placeholder={plain ? 'Address (optional)' : 'github.com/you/project'}
                onChange={(e) => onChange(patchIn(links, id, { href: e.target.value }))}
              />
              <IconButton icon="trash" label={`Delete ${l.text || 'this link'}`} small onClick={() => onChange(without(links, id))} />
            </div>
          );
        }}
      </Sortable>
      <Button small variant="ghost" className="ml-8 self-start" onClick={() => onChange([...links, textLink()])}>
        <Icon name="plus" size={12} />
        {add}
      </Button>
    </div>
  );
}
