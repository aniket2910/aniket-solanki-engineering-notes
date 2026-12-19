import { PageIntro } from '@/features/system-design/ui/PageIntro';
import { content } from '@/features/system-design/content/repository';
import { FeaturedSystem } from './systems/FeaturedSystem';
import { Roadmap } from './systems/Roadmap';
import './pages.css';

export function SystemsPage() {
  const ready = content.systems.filter((s) => s.meta.status !== 'planned');
  const planned = content.systems.filter((s) => s.meta.status === 'planned');

  return (
    <div className="page">
      <PageIntro
        eyebrow="Systems"
        title="Real products, one decision at a time."
        lead="Each system comes with a full write-up, a reference architecture you can click through, and a practice board."
      />
      <div className="features">
        {ready.map((s) => (
          <FeaturedSystem key={s.meta.slug} meta={s.meta} />
        ))}
      </div>
      <Roadmap items={planned.map((s) => s.meta)} />
    </div>
  );
}
