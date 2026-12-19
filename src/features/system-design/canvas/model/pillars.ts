import type { Pillar } from '../../content/types';

/** Display order and labels for reasoning pillars — the angles an interviewer probes from. */
export const PILLARS: { id: Pillar; label: string }[] = [
  { id: 'ownership', label: 'My role & boundary' },
  { id: 'api', label: 'API & versioning' },
  { id: 'scale', label: 'Scaling' },
  { id: 'data', label: 'Data & storage' },
  { id: 'consistency', label: 'Consistency' },
  { id: 'failure', label: 'Failure handling' },
  { id: 'rate-limit', label: 'Rate limiting' },
  { id: 'performance', label: 'Performance' },
  { id: 'security', label: 'Security' },
  { id: 'observability', label: 'Observability' },
  { id: 'operations', label: 'Operations & automation' },
];

export const pillarLabel = (id: Pillar) => PILLARS.find((p) => p.id === id)?.label ?? id;
