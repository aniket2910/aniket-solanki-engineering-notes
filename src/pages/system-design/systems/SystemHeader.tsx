import type { SystemMeta } from '@/features/system-design/content/types';
import { CaseHeader } from '../shared/CaseHeader';

export const SYSTEM_TABS = ['notes', 'design', 'practice'] as const;
export type SystemTab = (typeof SYSTEM_TABS)[number];

const TABS = [
  { id: 'notes', label: 'Notes' },
  { id: 'design', label: 'Design' },
  { id: 'practice', label: 'Practice' },
];

export function SystemHeader({ meta, tab }: { meta: SystemMeta; tab: SystemTab }) {
  return (
    <CaseHeader
      back={{ to: '/read/system-design/systems', label: meta.title.split(' (')[0] }}
      base={`/read/system-design/systems/${meta.slug}`}
      tabs={TABS}
      active={tab}
      meta={meta.examples.slice(0, 3).join(' · ')}
    />
  );
}
