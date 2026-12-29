import { SegmentedNav } from '@/features/system-design/ui/Segmented';

interface CaseHeaderProps {
  title: string;
  base: string;
  tabs: { id: string; label: string }[];
  active: string;
  meta?: string;
}

/** Slim sub-header shared by systems and work case studies: title, view switch, small meta. */
export function CaseHeader({ title, base, tabs, active, meta }: CaseHeaderProps) {
  return (
    <div className="subbar">
      <span className="subbar__title">{title}</span>
      <SegmentedNav label="View" activeId={active} items={tabs.map((t) => ({ ...t, to: `${base}/${t.id}` }))} />
      <span className="subbar__meta">{meta}</span>
    </div>
  );
}
