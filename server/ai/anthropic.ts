// The Anthropic API, through anthropicHttp.ts. Plain tasks use structured output; research turns on
// server-side web search and reads the JSON out of the final text (structured output and web
// citations cannot be combined), with the cited pages as sources.

import type { Link } from '../../src/features/tracker/model/aiTypes.ts';
import { postMessages } from './anthropicHttp.ts';
import { AiError, jsonIn, schemaNote, type Ask, type Provider } from './provider.ts';

export const DEFAULT_ANTHROPIC_MODEL = 'claude-opus-5-5';

// Only the fields this file reads. The API can add fields; nothing here rejects unknown ones.
type Citation = { type: string; url: string; title?: string | null };
type Block =
  | { type: 'text'; text: string; citations?: Citation[] | null }
  | { type: 'web_search_tool_result'; content: { title: string; url: string }[] | { error_code: string } }
  | { type: string };
type Message = { content: Block[]; stop_reason: string };

const isText = (b: Block): b is Extract<Block, { type: 'text' }> => b.type === 'text';
const isSearch = (b: Block): b is Extract<Block, { type: 'web_search_tool_result' }> => b.type === 'web_search_tool_result';

/** Pages the answer cites first, then the other search results, without repeats. */
function sourcesOf(content: Block[]): Link[] {
  const cited: Link[] = [];
  const found: Link[] = [];
  for (const b of content) {
    if (isText(b)) for (const c of b.citations ?? []) if (c.type === 'web_search_result_location') cited.push({ title: c.title ?? c.url, url: c.url });
    // A failed search returns an error object instead of a list.
    if (isSearch(b) && Array.isArray(b.content)) for (const r of b.content) found.push({ title: r.title, url: r.url });
  }
  return [...cited, ...found].filter((l, i, all) => all.findIndex((x) => x.url === l.url) === i).slice(0, 12);
}

export function anthropicProvider(apiKey: string, model = DEFAULT_ANTHROPIC_MODEL): Provider {
  const key = apiKey || process.env.ANTHROPIC_API_KEY || '';
  return {
    by: `anthropic · ${model}`,
    web: true,
    async ask({ system, prompt, schema, web }: Ask) {
      const messages: { role: 'user' | 'assistant'; content: unknown }[] = [{ role: 'user', content: prompt }];
      const content: Block[] = [];
      // A long web search can pause; sending the turn back lets the server carry on.
      for (let turn = 0; turn < 4; turn++) {
        const res = await postMessages<Message>(
          key,
          {
            model,
            max_tokens: 16000,
            // On a policy decline the API re-runs the request on a fallback model in the same call.
            fallbacks: 'default',
            system: web ? `${system}\n\n${schemaNote(schema)}` : system,
            output_config: web ? { effort: 'medium' } : { effort: 'medium', format: { type: 'json_schema', schema } },
            ...(web ? { tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 6 }] } : {}),
            messages,
          },
          ['server-side-fallback-2026-07-01'],
        );
        content.push(...res.content);
        if (res.stop_reason === 'refusal') throw new AiError('The model declined this request.');
        if (res.stop_reason !== 'pause_turn') break;
        messages.splice(1, messages.length - 1, { role: 'assistant', content: [...content] });
      }
      const text = content.flatMap((b) => (isText(b) ? [b.text] : [])).join('');
      return { data: jsonIn(text), sources: web ? sourcesOf(content) : [] };
    },
  };
}
