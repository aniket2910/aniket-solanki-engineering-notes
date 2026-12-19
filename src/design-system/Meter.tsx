import { cx } from '../shared/lib/cx';

export type MeterTone = 'accent' | 'viz-1' | 'viz-2' | 'viz-3' | 'viz-4' | 'viz-5';

// Literal class strings so Tailwind can see them. The bar is a native <progress>, so no inline width.
const FILL: Record<MeterTone, string> = {
  accent: '[&::-webkit-progress-value]:bg-accent [&::-moz-progress-bar]:bg-accent',
  'viz-1': '[&::-webkit-progress-value]:bg-viz-1 [&::-moz-progress-bar]:bg-viz-1',
  'viz-2': '[&::-webkit-progress-value]:bg-viz-2 [&::-moz-progress-bar]:bg-viz-2',
  'viz-3': '[&::-webkit-progress-value]:bg-viz-3 [&::-moz-progress-bar]:bg-viz-3',
  'viz-4': '[&::-webkit-progress-value]:bg-viz-4 [&::-moz-progress-bar]:bg-viz-4',
  'viz-5': '[&::-webkit-progress-value]:bg-viz-5 [&::-moz-progress-bar]:bg-viz-5',
};

export const DOT: Record<MeterTone, string> = {
  accent: 'bg-accent',
  'viz-1': 'bg-viz-1',
  'viz-2': 'bg-viz-2',
  'viz-3': 'bg-viz-3',
  'viz-4': 'bg-viz-4',
  'viz-5': 'bg-viz-5',
};

type Props = { value: number; max: number; label: string; size?: 'sm' | 'md'; tone?: MeterTone; className?: string };

/** A thin progress bar: checklists, walkthroughs, server load. */
export function Meter({ value, max, label, size = 'md', tone = 'accent', className }: Props) {
  return (
    <progress
      value={value}
      max={Math.max(max, 1)}
      aria-label={label}
      className={cx(
        'block w-full appearance-none overflow-hidden rounded-full bg-fill [&::-webkit-progress-bar]:bg-fill [&::-webkit-progress-value]:transition-all [&::-webkit-progress-value]:duration-300',
        size === 'sm' ? 'h-0.5' : 'h-2',
        FILL[tone],
        className,
      )}
    />
  );
}
