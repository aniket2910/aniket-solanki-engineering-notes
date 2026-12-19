import { Icon } from '../../../../design-system/Icon';

/** The busy line or the error under an AI button. */
export function AiStatus({ busy, error, working = 'Working…' }: { busy: boolean; error: string; working?: string }) {
  if (busy)
    return (
      <p className="inline-flex items-center gap-2 text-sm text-ink-3" role="status">
        <Icon name="spark" size={14} className="animate-pulse text-accent" />
        {working}
      </p>
    );
  return error ? (
    <p className="text-sm text-danger" role="alert">
      {error}
    </p>
  ) : null;
}
