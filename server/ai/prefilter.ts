// F2: before your own words go to a cloud model, strip emails, phone numbers and pay figures.
// With a local Ollama model set, it also rewrites the text to drop names of private people.

import type { AiSettings } from './config.ts';
import { chat } from './openai.ts';

const PATTERNS: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]'],
  [/(?:\+\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?){2,4}\d{3,5}/g, '[phone]'],
  [/(?:₹|\$|€|£|rs\.?|inr|usd)\s?\d[\d,.]*\s?(?:k|l|lpa|lakh|lakhs|cr|m)?\b/gi, '[amount]'],
  [/\b\d[\d,.]*\s?(?:lpa|lakhs?|ctc|k\/yr)\b/gi, '[amount]'],
];

/** The pattern scrub alone: fast, local, no model needed. */
export const scrub = (text: string) => PATTERNS.reduce((t, [re, to]) => t.replace(re, to), text);

/** True when the text would leave this machine. */
export function isCloud(s: AiSettings) {
  if (s.provider === 'anthropic' || s.provider === 'claude-code') return true;
  if (s.provider === 'openai') return !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?\//.test(`${s.openaiBaseUrl}/`);
  return false;
}

export async function prefilter(s: AiSettings, text: string): Promise<string> {
  if (!s.prefilter || !isCloud(s) || !text.trim()) return text;
  const scrubbed = scrub(text);
  if (!s.prefilterModel) return scrubbed;
  const system =
    'Rewrite the text so it can be shared. Replace names of private people with their role (a recruiter, a friend, the interviewer), and remove emails, phone numbers and pay figures. Keep company names, job titles, links, dates and everything else exactly. Reply as JSON: {"text": "..."}';
  try {
    const out = JSON.parse(await chat({ baseUrl: `${s.ollamaUrl}/v1`, key: '', model: s.prefilterModel, label: 'ollama' }, system, scrubbed)) as { text?: unknown };
    return typeof out.text === 'string' && out.text.trim() ? scrub(out.text) : scrubbed;
  } catch {
    return scrubbed; // the local model is optional; the pattern scrub still applied
  }
}
