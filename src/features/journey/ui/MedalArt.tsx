import { icons, type IconName } from '../../../design-system/icons';
import { cx } from '../../../shared/lib/cx';
import type { Quality } from '../../tracker/model/journalTypes';

const ICON: Record<Quality, IconName> = { ownership: 'target', leadership: 'route', mentorship: 'nodes', communication: 'chat', accountability: 'check' };
const RINGS = [24, 28.5, 33, 37.5];
const TICKS = Array.from({ length: 24 }, (_, i) => i * 15);

/** One ring for each level, a filled centre from the third, and a crown of rays at the top. */
export function MedalArt({ quality, level }: { quality: Quality; level: number }) {
  const solid = level >= 3;
  return (
    <svg viewBox="0 0 96 96" width={88} height={88} aria-hidden className="shrink-0">
      {level === 4 && TICKS.map((a) => <line key={a} x1={48} y1={4} x2={48} y2={8} transform={`rotate(${a} 48 48)`} strokeWidth={2} strokeLinecap="round" className="stroke-accent" />)}
      {RINGS.map((r, i) => (i < level ? <circle key={r} cx={48} cy={48} r={r} fill="none" strokeWidth={1.8} className="stroke-accent" /> : null))}
      <circle cx={48} cy={48} r={20} strokeWidth={level ? 0 : 1.5} strokeDasharray={level ? undefined : '4 4'} className={cx(level === 0 && 'fill-none stroke-line-strong', level > 0 && (solid ? 'fill-accent' : 'fill-accent-soft'))} />
      <svg x={37} y={37} width={22} height={22} viewBox="0 0 24 24" fill="none" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={solid ? 'stroke-surface' : level ? 'stroke-accent' : 'stroke-ink-4'} dangerouslySetInnerHTML={{ __html: icons[ICON[quality]] }} />
    </svg>
  );
}
