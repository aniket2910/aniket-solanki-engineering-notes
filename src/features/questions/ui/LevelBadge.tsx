import { Badge, type BadgeTone } from '../../../design-system/Badge';
import type { Level } from '../parse';

const TONE: Record<Level, BadgeTone> = { basic: 'neutral', intermediate: 'accent', advanced: 'strong' };

export const LEVEL_LABEL: Record<Level, string> = { basic: 'Basic', intermediate: 'Intermediate', advanced: 'Advanced' };

/** The question's level as a small pill; a subject can rename the levels (e.g. Opening / Follow-up). */
export function LevelBadge({ level, label = LEVEL_LABEL[level] }: { level: Level; label?: string }) {
  return <Badge tone={TONE[level]}>{label}</Badge>;
}
