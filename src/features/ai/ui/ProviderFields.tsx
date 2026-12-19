import { Field, TextInput } from '../../../design-system/form/Field';
import type { AiConfig, AiConfigPatch } from '../api';

type Props = { draft: AiConfigPatch; config: AiConfig; onChange: (patch: AiConfigPatch) => void };

const keyHint = (saved: boolean) => (saved ? 'A key is saved. Type a new one to replace it.' : 'Saved to .env on this machine, never sent to the browser again.');

/** The few fields each provider needs. */
export function ProviderFields({ draft, config, onChange }: Props) {
  const model = (placeholder: string, hint?: string) => (
    <Field label="Model" hint={hint}>
      <TextInput value={draft.model ?? ''} onChange={(e) => onChange({ model: e.target.value })} placeholder={placeholder} />
    </Field>
  );
  switch (draft.provider) {
    case 'anthropic':
      return (
        <>
          <Field label="Anthropic API key" hint={keyHint(config.hasAnthropicKey)}>
            <TextInput type="password" autoComplete="off" value={draft.anthropicKey ?? ''} onChange={(e) => onChange({ anthropicKey: e.target.value })} placeholder={config.hasAnthropicKey ? '••••••••' : 'sk-ant-…'} />
          </Field>
          {model('claude-opus-5-5', 'Empty means claude-opus-5-5. Research and prep search the web.')}
        </>
      );
    case 'claude-code':
      return (
        <>
          <p className="text-sm text-ink-3">
            Uses the <code>claude</code> command on this machine with your Claude subscription. Log in to Claude Code once; no key needed. Research and prep can search the web.
          </p>
          {model('Claude Code default', 'Optional, for example sonnet or opus.')}
        </>
      );
    case 'openai':
      return (
        <>
          <Field label="Base URL" hint="Any OpenAI-compatible API: OpenAI, OpenRouter, LM Studio…">
            <TextInput value={draft.openaiBaseUrl ?? ''} onChange={(e) => onChange({ openaiBaseUrl: e.target.value })} />
          </Field>
          <Field label="API key" hint={keyHint(config.hasOpenaiKey)}>
            <TextInput type="password" autoComplete="off" value={draft.openaiKey ?? ''} onChange={(e) => onChange({ openaiKey: e.target.value })} placeholder={config.hasOpenaiKey ? '••••••••' : 'sk-…'} />
          </Field>
          {model('Model name', 'Required. No web search: research answers from what the model knows.')}
        </>
      );
    case 'ollama':
      return (
        <>
          <Field label="Ollama URL">
            <TextInput value={draft.ollamaUrl ?? ''} onChange={(e) => onChange({ ollamaUrl: e.target.value })} />
          </Field>
          {model('llama3.2', 'Required: a model you have pulled. Free and fully local, but smaller and without web search.')}
        </>
      );
    default:
      return <p className="text-sm text-ink-3">AI is off. Everything works by hand; the AI buttons stay hidden.</p>;
  }
}
