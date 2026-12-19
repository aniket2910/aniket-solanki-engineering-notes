// Runs one task: clean your own words, ask the provider, clean what came back.

import type { AiSettings } from './config.ts';
import { OUT_OF_SCOPE } from '../../src/features/tracker/model/assistantTypes.ts';
import { inScope } from './guard.ts';
import { prefilter } from './prefilter.ts';
import { AiError, type Provider } from './provider.ts';
import { TASKS } from './tasks/index.ts';
import type { Input, Task } from './tasks/task.ts';
import type { MemKind } from '../memory/records.ts';
import { noteUse, pack, tokens } from '../memory/pack.ts';
import type { Hit } from '../memory/vectors.ts';

/** What a task may recall from the local index; absent when no embedding model is set. */
export type Recall = (query: string, k: number, kinds?: MemKind[]) => Promise<Hit[]>;

async function recalled(task: Task, input: Input, settings: AiSettings, recall?: Recall) {
  if (!task.recall || !recall || !settings.embedModel) return { text: '', records: 0 };
  const query = task.recall.query(input);
  if (!query.trim()) return { text: '', records: 0 };
  try {
    const hits = await recall(query, task.recall.k, task.recall.kinds);
    return { text: await pack(settings, query, hits), records: hits.length };
  } catch {
    return { text: '', records: 0 }; // retrieval is a bonus: the call still goes without it
  }
}

export async function runTask(name: string, input: Input, settings: AiSettings, provider: Provider, recall?: Recall) {
  const task = TASKS[name];
  if (!task) throw new AiError(`Unknown AI task: ${name}`);
  if (task.guard && typeof input.text === 'string' && (await inScope(settings, input.text)) === false) {
    return { result: { inScope: false, reply: OUT_OF_SCOPE, actions: [] }, by: 'local scope check', web: false, sent: {} };
  }
  const clean: Input = task.prepare ? await task.prepare({ ...input }) : { ...input };
  const memo = await recalled(task, clean, settings, recall);
  if (memo.text) clean.recalled = memo.text;
  for (const k of [...task.private, 'recalled']) if (typeof clean[k] === 'string') clean[k] = await prefilter(settings, clean[k]);
  const web = task.web && provider.web;
  const note = task.web && !provider.web ? '\n\nYou cannot browse the web here: answer from what you know, say how current it is, and give no links you are unsure of.' : '';
  const prompt = task.prompt(clean);
  const answer = await provider.ask({ system: task.system + note, prompt, schema: task.schema, web });
  noteUse({ task: name, at: new Date().toISOString(), by: provider.by, sent: tokens(task.system + prompt + JSON.stringify(task.schema)), recalled: tokens(typeof clean.recalled === 'string' ? clean.recalled : ''), records: memo.records });
  const result = task.finish(answer.data, { sources: answer.sources, by: provider.by, today: new Date().toISOString().slice(0, 10) }, clean);
  if (result === undefined) throw new AiError('The answer could not be used. Try again, or fill it in by hand.');
  return { result, by: provider.by, web, sent: clean };
}
