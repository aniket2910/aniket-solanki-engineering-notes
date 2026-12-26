type Props = { label: string; checked: boolean; onChange: (v: boolean) => void };

/** A small on/off setting. */
export function Check({ label, checked, onChange }: Props) {
  return (
    <label className="flex w-fit cursor-pointer items-center gap-2 text-xs text-ink-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 cursor-pointer accent-accent" />
      {label}
    </label>
  );
}
