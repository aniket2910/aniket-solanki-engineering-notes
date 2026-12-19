import { memo } from 'react';
import { icons, type IconName } from './icons';

type IconProps = { name: IconName; size?: number; className?: string; strokeWidth?: number };

function IconBase({ name, size = 18, className, strokeWidth = 1.6 }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      dangerouslySetInnerHTML={{ __html: icons[name] }}
    />
  );
}

export const Icon = memo(IconBase);
export type { IconName };
