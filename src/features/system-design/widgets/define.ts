import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export interface WidgetDef {
  title: string;
  caption: string;
  Component: LazyExoticComponent<ComponentType>;
}

/** Factory: each widget is code-split and only downloaded when a page embeds it. */
export const widget = <K extends string>(title: string, caption: string, load: () => Promise<Record<K, ComponentType>>, name: K): WidgetDef => ({
  title,
  caption,
  Component: lazy(() => load().then((m) => ({ default: m[name] }))),
});
