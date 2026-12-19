import type { SystemMeta } from '@/features/system-design/content/types';

/** Planned systems: quiet, informative, not clickable. */
export function Roadmap({ items }: { items: SystemMeta[] }) {
  if (!items.length) return null;
  return (
    <section className="sd-group">
      <h2 className="group__title">On the roadmap</h2>
      <ul className="rows">
        {items.map((meta) => (
          <li key={meta.slug} className="row row--static">
            <span className="row__body">
              <span className="row__title">{meta.title}</span>
              <span className="row__text">{meta.summary}</span>
            </span>
            <span className="row__meta">{meta.difficulty}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
