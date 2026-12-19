import { parseFrontMatter } from './frontMatter';
import { viteContentSources, type ContentSources } from './sources';
import type { Fundamental, FundamentalCategory, SystemEntry, SystemMeta } from './types';

/** Read-only access to all learning content. Pages depend on this interface only. */
export interface ContentRepository {
  fundamentals: Fundamental[];
  categories: FundamentalCategory[];
  systems: SystemEntry[];
  fundamental(slug: string): Fundamental | undefined;
  system(slug: string): SystemEntry | undefined;
  neighbours(slug: string): { prev?: Fundamental; next?: Fundamental };
}

const fileSlug = (path: string) => path.split('/').pop()!.replace(/\.md$/, '').replace(/^\d+-/, '');
const dirSlug = (path: string) => path.split('/').slice(-2, -1)[0];
const statusRank: Record<SystemMeta['status'], number> = { ready: 0, draft: 1, planned: 2 };

function toFundamental(path: string, raw: string): Fundamental {
  const { data, body } = parseFrontMatter(raw);
  return {
    slug: data.slug || fileSlug(path),
    title: data.title || fileSlug(path),
    summary: (data.summary || '').replace(/`/g, ''),
    category: data.category || 'General',
    order: Number(data.order ?? 999),
    body,
  };
}

function groupByCategory(items: Fundamental[]): FundamentalCategory[] {
  const groups = new Map<string, Fundamental[]>();
  for (const item of items) groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
  return [...groups].map(([name, list]) => ({ name, items: list }));
}

function toSystems(src: ContentSources): SystemEntry[] {
  return Object.entries(src.systemMeta)
    .map(([path, meta]) => {
      const base = path.replace(/meta\.json$/, '');
      return {
        meta: { ...meta, slug: dirSlug(path) },
        notes: src.systemNotes[`${base}notes.md`],
        design: src.systemDesigns[`${base}design.json`],
      };
    })
    .sort((a, b) => statusRank[a.meta.status] - statusRank[b.meta.status] || a.meta.title.localeCompare(b.meta.title));
}

/** Factory: build a repository from any set of sources. */
export function createContentRepository(src: ContentSources): ContentRepository {
  const fundamentals = Object.entries(src.fundamentals)
    .map(([path, raw]) => toFundamental(path, raw))
    .sort((a, b) => a.order - b.order);
  const systems = toSystems(src);

  return {
    fundamentals,
    categories: groupByCategory(fundamentals),
    systems,
    fundamental: (slug) => fundamentals.find((f) => f.slug === slug),
    system: (slug) => systems.find((s) => s.meta.slug === slug),
    neighbours(slug) {
      const i = fundamentals.findIndex((f) => f.slug === slug);
      return { prev: fundamentals[i - 1], next: i >= 0 ? fundamentals[i + 1] : undefined };
    },
  };
}

export const content = createContentRepository(viteContentSources);
