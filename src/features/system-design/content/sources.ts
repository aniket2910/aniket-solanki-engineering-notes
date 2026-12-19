import type { SystemDesignSpec, SystemMeta } from './types';

/** Raw files keyed by path. The repository depends on this shape, not on Vite — easy to fake in tests. */
export interface ContentSources {
  fundamentals: Record<string, string>;
  systemMeta: Record<string, SystemMeta>;
  systemNotes: Record<string, string>;
  systemDesigns: Record<string, SystemDesignSpec>;
}

/** Bundled at build time by Vite. */
export const viteContentSources: ContentSources = {
  fundamentals: import.meta.glob('@content/system-design/fundamentals/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>,
  systemMeta: import.meta.glob('@content/system-design/systems/*/meta.json', { import: 'default', eager: true }) as Record<string, SystemMeta>,
  systemNotes: import.meta.glob('@content/system-design/systems/*/notes.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>,
  systemDesigns: import.meta.glob('@content/system-design/systems/*/design.json', { import: 'default', eager: true }) as Record<string, SystemDesignSpec>,
};
