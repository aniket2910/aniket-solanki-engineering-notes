import { cx } from '../shared/lib/cx';
import { Icon, type IconName } from './Icon';

type Props = { icon: IconName; label: string; onClick: () => void; className?: string; small?: boolean; disabled?: boolean };

/** A round, quiet icon-only button. The label is for screen readers and the tooltip. */
export function IconButton({ icon, label, onClick, className, small, disabled }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cx(className, small ? 'size-6' : 'size-8', 'grid cursor-pointer disabled:cursor-default disabled:opacity-30 place-items-center rounded-full text-ink-3 transition-colors duration-150 hover:bg-fill hover:text-ink')}
    >
      <Icon name={icon} size={small ? 14 : 17} />
    </button>
  );
}
