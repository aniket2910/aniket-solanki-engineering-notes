import { useEffect, useState } from 'react';
import { Button } from '../../../design-system/Button';
import { YesNo } from '../../../design-system/form/Chips';
import { Field, Select, TextInput } from '../../../design-system/form/Field';
import { saveAiConfig, testAi, type AiConfigPatch, type ProviderKind } from '../api';
import { setAiConfig, useAi } from '../useAi';
import { ProviderFields } from './ProviderFields';

const PROVIDERS: { value: ProviderKind; label: string }[] = [
  { value: 'none', label: 'Off' },
  { value: 'anthropic', label: 'Anthropic API key' },
  { value: 'claude-code', label: 'Claude Code (your subscription)' },
  { value: 'openai', label: 'OpenAI-compatible' },
  { value: 'ollama', label: 'Ollama (local)' },
];

/** Pick a provider, give it what it needs, and check it answers. Saved to .env by the local server. */
export function AiSettings() {
  const { phase, config } = useAi();
  const [draft, setDraft] = useState<AiConfigPatch>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (config) setDraft({ provider: config.provider, model: config.model, openaiBaseUrl: config.openaiBaseUrl, ollamaUrl: config.ollamaUrl, prefilter: config.prefilter, prefilterModel: config.prefilterModel, embedModel: config.embedModel });
  }, [config]);

  if (phase === 'loading') return <p className="text-sm text-ink-4">Loading…</p>;
  if (!config) return <p className="text-sm text-ink-3">AI needs the local server: run the app with npm run dev or npm start. Everything else works without it.</p>;

  const act = async (job: () => Promise<string>) => {
    setBusy(true);
    setMessage('');
    try {
      setMessage(await job());
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };
  const save = () =>
    act(async () => {
      const patch = { ...draft };
      if (!patch.anthropicKey) delete patch.anthropicKey;
      if (!patch.openaiKey) delete patch.openaiKey;
      setAiConfig(await saveAiConfig(patch));
      return `Saved to ${config.file}.`;
    });
  const test = () => act(async () => ((await testAi()).ok ? 'It answered. AI is ready.' : 'It answered, but not as expected.'));
  const changed = (patch: AiConfigPatch) => setDraft({ ...draft, ...patch });

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <Field label="Provider">
        <Select value={draft.provider ?? 'none'} options={PROVIDERS} onChange={(v) => changed({ provider: v as ProviderKind, model: '' })} />
      </Field>
      <ProviderFields draft={draft} config={config} onChange={changed} />
      {draft.provider !== 'none' && (
        <>
          <YesNo label="Clean my notes before they leave this machine" value={draft.prefilter} onChange={(v) => changed({ prefilter: v ?? false })} yes="Clean them" no="Send as written" />
          {draft.prefilter && (
            <Field label="Local cleaning model (optional)" hint="An Ollama model that also removes names. Without one, emails, phone numbers and pay figures are still stripped.">
              <TextInput value={draft.prefilterModel ?? ''} onChange={(e) => changed({ prefilterModel: e.target.value })} placeholder="llama3.2" />
            </Field>
          )}
          <Field label="Local embedding model (optional)" hint="An Ollama embedding model indexes your records and the Read notes on this machine, so each paid call gets only the few that match.">
            <TextInput value={draft.embedModel ?? ''} onChange={(e) => changed({ embedModel: e.target.value })} placeholder="nomic-embed-text" />
          </Field>
        </>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" small disabled={busy} onClick={save}>
          Save
        </Button>
        <Button small disabled={busy || config.provider === 'none'} onClick={test}>
          {busy ? 'Working…' : 'Test the saved provider'}
        </Button>
        {message && <span className="text-sm text-ink-3">{message}</span>}
      </div>
    </div>
  );
}
