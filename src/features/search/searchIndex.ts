export type SearchGroup = 'Go to' | 'DSA problems' | 'DSA concepts' | 'Systems' | 'Topics' | 'Playbook' | 'Questions';

export interface SearchItem {
  id: string;
  title: string;
  subtitle: string;
  group: SearchGroup;
  to: string;
  /** Lower-cased extra text matched against (section headings, tags, patterns). */
  keywords: string;
}

/** Rank: title prefix > word in title > title substring > keyword hit. Every query word must match. */
export function searchItems(items: SearchItem[], query: string, limit = 12): SearchItem[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words.length) return items.filter((i) => i.group === 'Go to' || i.group === 'Systems');

  const score = (item: SearchItem) => {
    const title = item.title.toLowerCase();
    let total = 0;
    for (const w of words) {
      if (title.startsWith(w)) total += 8;
      else if (new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(title)) total += 5;
      else if (title.includes(w)) total += 3;
      else if (item.keywords.includes(w) || item.subtitle.toLowerCase().includes(w)) total += 1;
      else return 0;
    }
    return total;
  };

  return items
    .map((item) => ({ item, s: score(item) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((r) => r.item);
}
