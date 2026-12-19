// The browser side of the AI API. Keys never come back here, only whether one is saved.

export type ProviderKind = 'none' | 'anthropic' | 'claude-code' | 'openai' | 'ollama';

export interface AiConfig {
  provider: ProviderKind;
  model: string;
  openaiBaseUrl: string;
  ollamaUrl: string;
  prefilter: boolean;
  prefilterModel: string;
  /** I22: the Ollama embedding model for the local index; empty turns retrieval off. */
  embedModel: string;
  hasAnthropicKey: boolean;
  hasOpenaiKey: boolean;
  /** Whether this provider can search the web (research and prep get sources). */
  web: boolean;
  /** Where the settings are saved: the project's .env file. */
  file: string;
}

/** Fields the Settings form can change. A key is only sent when you typed a new one. */
export type AiConfigPatch = Partial<Omit<AiConfig, 'hasAnthropicKey' | 'hasOpenaiKey' | 'web' | 'file'>> & { anthropicKey?: string; openaiKey?: string };

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/ai/${path}`, { ...init, headers: { 'Content-Type': 'application/json' } });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? `The AI request failed (${res.status}).`);
  return body;
}

/** The current config, or null when there is no local server (a static build). */
export async function fetchAiConfig(): Promise<AiConfig | null> {
  try {
    const res = await fetch('/api/ai/config');
    return res.ok && res.headers.get('content-type')?.includes('json') ? ((await res.json()) as AiConfig) : null;
  } catch {
    return null;
  }
}

export const saveAiConfig = (patch: AiConfigPatch) => call<AiConfig>('config', { method: 'PUT', body: JSON.stringify(patch) });
export const testAi = () => call<{ ok: boolean; by: string }>('test', { method: 'POST', body: '{}' });
export const runAi = <T>(task: string, input: Record<string, unknown>) => call<{ result: T; by: string; web: boolean }>(`run/${task}`, { method: 'POST', body: JSON.stringify({ input }) });

export type MemKind = 'application' | 'round' | 'journal' | 'story' | 'note';
export interface MemoryStatus {
  where: string;
  counts: Partial<Record<MemKind, number>>;
  syncedAt?: string;
}
export interface AiUse {
  task: string;
  at: string;
  by: string;
  sent: number;
  recalled: number;
  records: number;
}

export const memoryStatus = () => call<MemoryStatus>('memory');
export const syncMemory = () => call<MemoryStatus & { embedded: number; removed: number; total: number }>('memory/sync', { method: 'POST', body: '{}' });
export const aiUsage = () => call<{ calls: AiUse[] }>('usage');
