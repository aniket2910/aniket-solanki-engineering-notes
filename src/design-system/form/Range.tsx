type Props = { label: string; value: number; min: number; max: number; step: number; show: string; onChange: (v: number) => void };

/** A slider with its name and current value above it. Arrow keys move it one step. */
export function Range({ label, value, min, max, step, show, onChange }: Props) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex justify-between gap-2 text-xs">
        <span className="font-medium text-ink-3">{label}</span>
        <span className="text-ink-4 tabular-nums">{show}</span>
      </span>
      <input type="range" value={value} min={min} max={max} step={step} onChange={(e) => onChange(Number(e.target.value))} className="h-5 w-full cursor-pointer accent-accent" />
    </label>
  );
}
