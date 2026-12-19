// I9: the scope guard. Before your words go to a paid model, a local model (the Ollama model set
// for the pre-filter) checks the request is about this app. Out of scope: the paid model is never called.

import type { AiSettings } from './config.ts';
import { isCloud } from './prefilter.ts';
import { chat } from './openai.ts';

const SYSTEM = [
  'You decide whether a message belongs in a personal job-search tracker.',
  'In scope: job applications, companies, roles, recruiters, interviews and rounds, feedback, offers and rejections, salary expectations, job-search targets, interview preparation, career achievements and resumes.',
  'Out of scope: anything else (general questions, coding help, chit-chat, other tasks).',
  'Reply as JSON: {"inScope": true} or {"inScope": false}.',
].join(' ');

/** true or false from the local model; undefined when there is none, so the main model decides. */
export async function inScope(s: AiSettings, text: string): Promise<boolean | undefined> {
  if (!s.prefilterModel || !isCloud(s) || !text.trim()) return undefined;
  try {
    const out = JSON.parse(await chat({ baseUrl: `${s.ollamaUrl.replace(/\/$/, '')}/v1`, key: '', model: s.prefilterModel, label: 'ollama' }, SYSTEM, text.slice(0, 2000))) as { inScope?: unknown };
    return typeof out.inScope === 'boolean' ? out.inScope : undefined;
  } catch {
    return undefined; // no local model running: fall back to the main model's own check
  }
}
