import { Card } from '@/design-system/Card';
import { Page, PageHeader } from '@/design-system/Page';
import { playgroundPath, problems } from '@/features/playground/problems';

export default function PlaygroundHomePage() {
  return (
    <Page>
      <PageHeader eyebrow="System Design · Playground" title="Break it, then fix it." lead="Send traffic to a small system, watch where it fails, and see what each fix gives you and what it costs." />
      <div className="grid gap-4 sm:grid-cols-2">
        {problems.map((p) => (
          <Card key={p.slug} to={playgroundPath.problem(p.slug)} icon="pulse" title={p.title} blurb={p.blurb} aside={<span className="text-xs text-ink-4">{p.skills.join(' · ')}</span>} />
        ))}
      </div>
    </Page>
  );
}
