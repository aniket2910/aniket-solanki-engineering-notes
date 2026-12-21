// AI settings live in the project's .env file (git-ignored), never in the browser. A value saved
// from Settings wins over the same variable in the environment (for example Docker's).

import { chmod, readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export type ProviderKind = 'none' | 'anthropic' | 'claude-code' | 'openai' | 'ollama';
export const PROVIDERS: ProviderKind[] = ['none', 'anthropic', 'claude-code', 'openai', 'ollama'];

export interface AiSettings {
  provider: ProviderKind;
  model: string;
  anthropicKey: string;
  openaiKey: string;
  openaiBaseUrl: string;
  ollamaUrl: string;
  /** F2: clean personal details out of what you typed before it goes to a cloud model. */
  prefilter: boolean;
  /** An Ollama model that rewrites the text too; empty means the built-in pattern scrub only. */
  prefilterModel: string;
  /** I22: an Ollama embedding model for the local index; empty means no retrieval. */
  embedModel: string;
}

const ENV: Record<keyof AiSettings, string> = {
  provider: 'AI_PROVIDER',
  model: 'AI_MODEL',
  anthropicKey: 'ANTHROPIC_API_KEY',
  openaiKey: 'OPENAI_API_KEY',
  openaiBaseUrl: 'OPENAI_BASE_URL',
  ollamaUrl: 'OLLAMA_URL',
  prefilter: 'AI_PREFILTER',
  prefilterModel: 'AI_PREFILTER_MODEL',
  embedModel: 'AI_EMBED_MODEL',
};

export const envFile = () => resolve(process.env.AI_ENV_FILE ?? '.env');

function parseEnv(text: string) {
  const out: Record<string, string> = {};
  for (const line of text.split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m) out[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return out;
}

const readEnv = async () => parseEnv(await readFile(envFile(), 'utf8').catch(() => ''));

export async function loadSettings(): Promise<AiSettings> {
  const file = await readEnv();
  const get = (k: keyof AiSettings) => file[ENV[k]] ?? process.env[ENV[k]] ?? '';
  const provider = get('provider') as ProviderKind;
  return {
    provider: PROVIDERS.includes(provider) ? provider : 'none',
    model: get('model'),
    anthropicKey: get('anthropicKey'),
    openaiKey: get('openaiKey'),
    openaiBaseUrl: get('openaiBaseUrl') || 'https://api.openai.com/v1',
    ollamaUrl: get('ollamaUrl') || 'http://localhost:11434',
    // Privacy by default: personal details are cleaned out unless you turned it off yourself.
    prefilter: get('prefilter') !== 'off',
    prefilterModel: get('prefilterModel'),
    embedModel: get('embedModel'),
  };
}

/** What the browser may see: everything except the keys, which show only as set or not. */
export function publicView(s: AiSettings) {
  const { anthropicKey, openaiKey, ...rest } = s;
  return { ...rest, hasAnthropicKey: !!anthropicKey, hasOpenaiKey: !!openaiKey, web: s.provider === 'anthropic' || s.provider === 'claude-code', file: envFile() };
}

const clean = (v: string) => v.replace(/[\r\n]/g, '').trim();

/** Writes the changed settings into .env, keeping every other line. An empty key string removes it. */
export async function saveSettings(patch: Partial<Record<keyof AiSettings, string | boolean>>) {
  const lines = (await readFile(envFile(), 'utf8').catch(() => '')).split('\n').filter((l, i, all) => l || i < all.length - 1);
  for (const [k, raw] of Object.entries(patch) as [keyof AiSettings, string | boolean][]) {
    if (!(k in ENV) || raw === undefined) continue;
    const name = ENV[k];
    const value = typeof raw === 'boolean' ? (raw ? 'on' : 'off') : clean(raw);
    if (k === 'provider' && !PROVIDERS.includes(value as ProviderKind)) continue;
    const at = lines.findIndex((l) => new RegExp(`^\\s*${name}\\s*=`).test(l));
    const line = `${name}=${value}`;
    if (at >= 0) lines[at] = line;
    else lines.push(line);
  }
  const tmp = `${envFile()}.tmp`;
  await writeFile(tmp, `${lines.join('\n')}\n`, { mode: 0o600 });
  await rename(tmp, envFile());
  await chmod(envFile(), 0o600);
}
