import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../design-system/Button';
import { saveAiConfig, testAi } from '../../ai/api';
import { setAiConfig, useAi } from '../../ai/useAi';
import { AiStatus } from '../../tracker/ui/ai/AiStatus';

/** Shown until a provider that can search the web is set: one click connects your Claude subscription. */
export function ConnectClaude() {
  const { config: before } = useAi();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const connect = async () => {
    setBusy(true);
    setError('');
    try {
      const config = await saveAiConfig({ provider: 'claude-code', model: '' });
      await testAi();
      setAiConfig(config);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not connect.');
      // It did not answer, so go back to what was set before.
      if (before) await saveAiConfig({ provider: before.provider, model: before.model }).catch(() => undefined);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-6 shadow-s">
      <h2 className="text-lg font-semibold text-ink">Claude is not connected yet</h2>
      <p className="max-w-2xl text-sm text-ink-3">
        With Claude, Job Scout also searches the rest of the web and looks up pay, ratings and stability for each job. It uses the Claude Code login on
        this machine, so your subscription covers it. This turns on the app’s other AI features too.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" disabled={busy} onClick={() => void connect()}>
          Use my Claude subscription
        </Button>
        <Link to="/settings" className="text-sm text-ink-3 hover:text-ink">
          Other options in Settings
        </Link>
        <AiStatus busy={busy} error={error} working="Checking that Claude answers…" />
      </div>
    </section>
  );
}
