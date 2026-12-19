import type { DesignConcern } from '../../../content/types';
import { PILLARS } from '../../model/pillars';
import { DetailSection } from './parts';

/** Reasoning on a component grouped by pillar — what to say about versioning, failure, scale… */
export function Concerns({ concerns }: { concerns?: DesignConcern[] }) {
  if (!concerns?.length) return null;
  return (
    <>
      {PILLARS.map(({ id, label }) => {
        const items = concerns.filter((c) => c.pillar === id);
        if (!items.length) return null;
        return (
          <DetailSection key={id} title={label}>
            <ul className="bullets">
              {items.map((c) => (
                <li key={c.text}>{c.text}</li>
              ))}
            </ul>
          </DetailSection>
        );
      })}
    </>
  );
}
