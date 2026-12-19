export interface FrontMatter {
  data: Record<string, string>;
  body: string;
}

/** Minimal front-matter parser: `key: value` lines between `---` fences. No YAML dependency needed. */
export function parseFrontMatter(raw: string): FrontMatter {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
  if (!match) return { data: {}, body: raw };
  const data: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    data[line.slice(0, idx).trim()] = line
      .slice(idx + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
  }
  return { data, body: raw.slice(match[0].length) };
}
