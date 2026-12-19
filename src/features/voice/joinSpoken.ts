/** Adds a dictated phrase to what is already written, with one space between. */
export const joinSpoken = (before: string, said: string) => (before.trim() ? `${before.trimEnd()} ${said}` : said);
