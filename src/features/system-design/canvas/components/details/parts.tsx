import type { ReactNode } from 'react';

/** Small labelled block inside a sheet. */
export function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="detail">
      <h4 className="detail__title">{title}</h4>
      {children}
    </section>
  );
}

export function BulletList({ items }: { items?: string[] }) {
  if (!items?.length) return null;
  return (
    <ul className="bullets">
      {items.map((text) => (
        <li key={text}>{text}</li>
      ))}
    </ul>
  );
}
