// Builds the provider chosen in Settings.

import { anthropicProvider, DEFAULT_ANTHROPIC_MODEL } from './anthropic.ts';
import { claudeCodeProvider } from './claudeCode.ts';
import type { AiSettings } from './config.ts';
import { openaiProvider } from './openai.ts';
import { AiError, type Provider } from './provider.ts';

export function pickProvider(s: AiSettings): Provider {
  switch (s.provider) {
    case 'anthropic':
      return anthropicProvider(s.anthropicKey, s.model || DEFAULT_ANTHROPIC_MODEL);
    case 'claude-code':
      return claudeCodeProvider(s.model);
    case 'openai':
      return openaiProvider({ baseUrl: s.openaiBaseUrl, key: s.openaiKey, model: s.model, label: 'openai' });
    case 'ollama':
      return openaiProvider({ baseUrl: `${s.ollamaUrl.replace(/\/$/, '')}/v1`, key: '', model: s.model, label: 'ollama' });
    default:
      throw new AiError('No AI provider is set up. Pick one in Settings; everything still works by hand.');
  }
}
