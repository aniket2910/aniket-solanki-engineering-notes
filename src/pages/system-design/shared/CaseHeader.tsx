import { Link } from 'react-router-dom';
import { Icon } from '@/design-system/Icon';
import { SegmentedNav } from '@/features/system-design/ui/Segmented';

interface CaseHeaderProps {
  back: { to: string; label: string };
  base: string;
  tabs: { id: string; label: string }[];
  active: string;
  meta?: string;
}

/** Slim sub-header shared by systems and work case studies: back link, view switch, small meta. */
export function CaseHeader({ back, base, tabs, active, meta }: CaseHeaderProps) {
  return (
    <div className="subbar">
      <Link to={back.to} className="subbar__back">
        <Icon name="chevronLeft" size={14} strokeWidth={2} />
        <span>{back.label}</span>
      </Link>
      <SegmentedNav label="View" activeId={active} items={tabs.map((t) => ({ ...t, to: `${base}/${t.id}` }))} />
      <span className="subbar__meta">{meta}</span>
    </div>
  );
}
