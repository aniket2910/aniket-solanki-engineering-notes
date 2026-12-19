import { Sheet } from '@/features/system-design/ui/Island';
import type { SystemDesignSpec, SystemMeta } from '../../../content/types';
import type { ComponentNode } from '../../model/types';
import { BulletList, DetailSection } from '../details/parts';
import { playbookSection } from '../../../playbook/playbook';
import { InterviewChecklist } from './InterviewChecklist';
import { SelfCheck } from './SelfCheck';

interface PracticeBriefProps {
  meta?: SystemMeta;
  reference?: SystemDesignSpec;
  nodes: ComponentNode[];
  onClose: () => void;
}

/** The interview prompt, the checklist, and a self-check — everything you need beside the board. */
export function PracticeBrief({ meta, reference, nodes, onClose }: PracticeBriefProps) {
  return (
    <Sheet title={meta ? `Design ${meta.title.split(' (')[0]}` : 'Playground'} subtitle={meta ? 'Interview brief' : 'Sketch anything'} onClose={onClose}>
      {meta ? (
        <>
          <DetailSection title="Functional requirements">
            <BulletList items={meta.requirements.functional} />
          </DetailSection>
          <DetailSection title="Non-functional requirements">
            <BulletList items={meta.requirements.nonFunctional} />
          </DetailSection>
        </>
      ) : (
        <p className="detail__lead">Export the board to keep it, or contribute it as a reference design.</p>
      )}
      <details className="revision">
        <summary>Ask before you draw</summary>
        <BulletList items={playbookSection('clarify')?.items.map((i) => i.title)} />
      </details>
      <DetailSection title="Checklist">
        <InterviewChecklist />
      </DetailSection>
      {reference && <SelfCheck reference={reference} nodes={nodes} />}
    </Sheet>
  );
}
