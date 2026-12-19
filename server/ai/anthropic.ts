// The Anthropic API through the official SDK. Plain tasks use structured output; research turns
// on server-side web search and reads the JSON out of the final text (structured output and
// web citations cannot be combined), with the cited pages as sources.

import Anthropic from '@anthropic-ai/sdk';
import type { Link } from '../../src/features/tracker/model/aiTypes.ts';
import { AiError, jsonIn, schemaNote, type Ask, type Provider } from './provider.ts';

export const DEFAULT_ANTHROPIC_MODEL = 'claude-opus-5-5';
type Block = Anthropic.Beta.BetaContentBlock;

/** Pages the answer cites first, then the other search results, without repeats. */
function sourcesOf(content: Block[]): Link[] {
  const cited: Link[] = [];
  const found: Link[] = [];
  for (const b of content) {
    if (b.type === 'text') for (const c of b.citations ?? []) if (c.type === 'web_search_result_location') cited.push({ title: c.title ?? c.url, url: c.url });
    if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const r of b.content) found.push({ title: r.title, url: r.url });
  }
  return [...cited, ...found].filter((l, i, all) => all.findIndex((x) => x.url === l.url) === i).slice(0, 12);
}

export function anthropicProvider(apiKey: string, model = DEFAULT_ANTHROPIC_MODEL): Provider {
  // With no key saved, the SDK falls back to ANTHROPIC_API_KEY or an `ant auth login` profile.
  const client = new Anthropic({ ...(apiKey ? { apiKey } : {}), timeout: 6 * 60_000, maxRetries: 2 });
  return {
    by: `anthropic · ${model}`,
    web: true,
    async ask({ system, prompt, schema, web }: Ask) {
      const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: 'user', content: prompt }];
      const content: Block[] = [];
      // A long web search can pause; sending the turn back lets the server carry on.
      for (let turn = 0; turn < 4; turn++) {
        const res = await client.beta.messages
          .create({
            model,
            max_tokens: 16000,
            betas: ['server-side-fallback-2026-07-01'],
            fallbacks: 'default',
            system: web ? `${system}\n\n${schemaNote(schema)}` : system,
            output_config: web ? { effort: 'medium' } : { effort: 'medium', format: { type: 'json_schema', schema } },
            ...(web ? { tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 6 }] } : {}),
            messages,
          })
          .catch((err: unknown) => {
            if (err instanceof Anthropic.AuthenticationError) throw new AiError('The Anthropic API key was refused. Check it in Settings.');
            if (err instanceof Anthropic.RateLimitError) throw new AiError('Anthropic rate limit reached. Wait a minute and try again.');
            if (err instanceof Anthropic.APIError) throw new AiError(`Anthropic API error ${err.status ?? ''}: ${err.message}`);
            throw err;
          });
        content.push(...res.content);
        if (res.stop_reason === 'refusal') throw new AiError('The model declined this request.');
        if (res.stop_reason !== 'pause_turn') break;
        messages.splice(1, messages.length - 1, { role: 'assistant', content: [...content] });
      }
      const text = content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
      return { data: jsonIn(text), sources: web ? sourcesOf(content) : [] };
    },
  };
}
