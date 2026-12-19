import { getCatalogItem } from '../../catalog';
import { BulletList } from './parts';

/** Generic flash-card for a component kind — revises the fundamentals while you design. */
export function RevisionCard({ kind, open = false }: { kind: string; open?: boolean }) {
  if (kind === 'note') return null;
  const item = getCatalogItem(kind);
  return (
    <details className="revision" open={open}>
      <summary>About {item.label.toLowerCase()}s</summary>
      <p>{item.blurb}</p>
      <div className="revision__cols">
        <div>
          <h5>Use when</h5>
          <BulletList items={item.useWhen} />
        </div>
        {item.watchOut.length > 0 && (
          <div>
            <h5>Watch out for</h5>
            <BulletList items={item.watchOut} />
          </div>
        )}
      </div>
    </details>
  );
}
