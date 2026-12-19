import { useEffect, useState } from 'react';
import { Button } from '../../../design-system/Button';
import { aiUsage, memoryStatus, syncMemory, type AiUse, type MemKind, type MemoryStatus } from '../api';
import { useAi } from '../useAi';

const KIND: Record<MemKind, string> = { application: 'applications', round: 'rounds', journal: 'journal entries', story: 'stories', note: 'Read notes' };

/** I22 and I23: what the local index holds, a way to build it, and what the recent calls cost in tokens. */
export function MemorySettings() {
  const { config } = useAi();
  const [status, setStatus] = useState<MemoryStatus>();
  const [calls, setCalls] = useState<AiUse[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    memoryStatus().then(setStatus, (err: Error) => setMessage(err.message));
    aiUsage().then((u) => setCalls(u.calls), () => undefined);
  }, []);
  if (!config) return null;

  const build = async () => {
    setBusy(true);
    setMessage('');
    try {
      const r = await syncMemory();
      setStatus(r);
      setMessage(`Indexed ${r.total} records: ${r.embedded} embedded now, ${r.removed} removed.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };
  const counts = Object.entries(status?.counts ?? {}).map(([k, n]) => `${n} ${KIND[k as MemKind]}`);

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <p className="text-sm text-ink-3">
        {status ? `${counts.length ? counts.join(', ') : 'Nothing indexed yet'}, in ${status.where}.` : 'Checking the index…'}
        {!config.embedModel && ' Set a local embedding model above to turn retrieval on.'}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button small disabled={busy || !config.embedModel} onClick={build}>
          {busy ? 'Embedding on this machine…' : 'Build or update the index'}
        </Button>
        {message && <span className="text-sm text-ink-3">{message}</span>}
      </div>
      {calls.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-ink-4">Recent calls, estimated tokens sent (and how many came from the index)</p>
          <ul className="flex flex-col divide-y divide-line text-sm">
            {calls.map((c) => (
              <li key={c.at} className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-ink-2">
                  {c.task} <span className="text-xs text-ink-4">{c.by}</span>
                </span>
                <span className="text-xs text-ink-3 tabular-nums">
                  ~{c.sent.toLocaleString()} tokens{c.records ? `, ${c.recalled.toLocaleString()} from ${c.records} records` : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
