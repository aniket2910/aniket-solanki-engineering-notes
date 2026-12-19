import { Sheet } from '@/features/system-design/ui/Island';
import { getCatalogItem } from '../../catalog';
import type { ComponentNode } from '../../model/types';
import { Concerns } from './Concerns';
import { RevisionCard } from './RevisionCard';
import { BulletList, DetailSection } from './parts';

/** Read-only explanation of a reference component: why it exists, what lost, what it costs. */
export function NodeDetails({ node, onClose }: { node: ComponentNode; onClose: () => void }) {
  const { data } = node;
  const item = getCatalogItem(data.kind);

  return (
    <Sheet title={data.label} subtitle={data.tech || item.label} onClose={onClose}>
      {data.why && (
        <DetailSection title="Why it’s here">
          <p className="detail__lead">{data.why}</p>
        </DetailSection>
      )}
      {!!data.alternatives?.length && (
        <DetailSection title="Considered instead">
          <BulletList items={data.alternatives} />
        </DetailSection>
      )}
      {!!data.tradeoffs?.length && (
        <DetailSection title="What it costs">
          <BulletList items={data.tradeoffs} />
        </DetailSection>
      )}
      <Concerns concerns={data.concerns} />
      <RevisionCard kind={data.kind} open={!data.why} />
    </Sheet>
  );
}
