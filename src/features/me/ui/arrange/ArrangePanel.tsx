import type { ReactNode } from 'react';
import { saveProfile } from '../../../tracker/model/journal';
import type { TrackerData } from '../../../tracker/model/types';
import { apply } from '../../../tracker/store/useTracker';
import { useResumeDraft } from '../../../tracker/ui/resume/useResumeDraft';
import { headerItems, skillKey } from '../../model/arrange';
import { linkIcon } from '../../model/links';
import { skillParts } from '../../model/resumeText';
import { AddLink } from './AddLink';
import { ExperienceArranger } from './ExperienceArranger';
import { PickAndOrder, type Choice } from './PickAndOrder';

const KIND_ICON = { Email: 'mail', Phone: 'phone', Location: 'pin' } as const;

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 border-t border-line pt-4 first:border-t-0 first:pt-0">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <p className="text-xs text-ink-4">{hint}</p>
      </div>
      {children}
    </section>
  );
}

/**
 * Arrange this resume next to its preview: what the header shows and in what order, the bullets
 * under each role, and which skill groups appear. Your saved profile and skills stay as they are.
 */
export function ArrangePanel({ data, onEditDetails }: { data: TrackerData; onEditDetails: () => void }) {
  const r = useResumeDraft();
  const p = data.profile;
  const header: Choice[] = headerItems(p).map((i) => ({
    key: i.key,
    title: i.text,
    detail: i.kind === 'Link' ? i.href?.replace(/^https?:\/\//, '') : i.kind,
    icon: i.kind === 'Link' ? linkIcon(i.href ?? '') : KIND_ICON[i.kind as keyof typeof KIND_ICON],
  }));
  const skills: Choice[] = p.skills.map((line) => ({ key: skillKey(line), title: skillKey(line), detail: skillParts(line).label ? skillParts(line).items : undefined }));
  const addLink = (link: { label: string; url: string }) => {
    apply(saveProfile({ ...p, links: [...p.links, link] }));
    if (r.layout.contact) r.setLayout({ contact: [...r.layout.contact, `link:${link.url}`] });
  };

  return (
    <div className="flex flex-col gap-5 rounded-l border border-line bg-surface p-5 shadow-s">
      <Section title="Header" hint="Drag to order. A new link is saved to your profile and shows on every resume you choose.">
        <PickAndOrder choices={header} selected={r.layout.contact} onChange={(contact) => r.setLayout({ contact })} label="Header items on this resume" />
        <AddLink onAdd={addLink} />
        <button type="button" onClick={onEditDetails} className="self-start text-xs text-ink-4 underline-offset-2 hover:text-ink hover:underline">
          Edit name, email, phone or location
        </button>
      </Section>
      <Section title="Experience" hint="Drag bullets to reorder, or past a role to show them under it on this resume only.">
        <ExperienceArranger data={data} compact />
      </Section>
      <Section title="Skills" hint="Choose the groups this job cares about and drag them into order. Edit the groups themselves in Me → Skills.">
        <PickAndOrder choices={skills} selected={r.layout.skills} onChange={(s) => r.setLayout({ skills: s })} label="Skill groups on this resume" />
      </Section>
    </div>
  );
}
