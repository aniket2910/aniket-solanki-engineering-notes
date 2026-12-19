import { Suspense } from 'react';
import { widgets } from './registry';
import './widgets.css';

/** Frame around an interactive explainer embedded in a Markdown page. */
export function Widget({ name }: { name: string }) {
  const def = widgets[name];
  if (!def) return <p className="muted">Unknown widget “{name}”.</p>;
  const { Component } = def;

  return (
    <figure className="widget">
      <figcaption className="widget__head">
        <span className="widget__eyebrow">Interactive</span>
        <span className="widget__title">{def.title}</span>
        <span className="widget__caption">{def.caption}</span>
      </figcaption>
      <div className="widget__body">
        <Suspense fallback={<div className="widget__loading" />}>
          <Component />
        </Suspense>
      </div>
    </figure>
  );
}
