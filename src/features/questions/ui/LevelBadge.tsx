import { Badge, type BadgeTone } from '../../../design-system/Badge';
import type { Level } from '../parse';

const TONE: Record<Level, BadgeTone> = { basic: 'neutral', intermediate: 'accent', advanced: 'strong' };

export const LEVEL_LABEL: Record<Level, string> = { basic: 'Basic', intermediate: 'Intermediate', advanced: 'Advanced' };

/** Basic, Intermediate or Advanced, as a small pill. */
export function LevelBadge({ level }: { level: Level }) {
  return <Badge tone={TONE[level]}>{LEVEL_LABEL[level]}</Badge>;
}
