import { Button } from '@/features/system-design/ui/Button';
import { PageIntro } from '@/features/system-design/ui/PageIntro';
import { playbook } from '@/features/system-design/playbook/playbook';
import { PlaybookSectionView } from '@/features/system-design/playbook/PlaybookSectionView';
import { usePlaybookProgress } from '@/features/system-design/playbook/usePlaybookProgress';
import { scrollToId } from '@/shared/lib/scrollToId';
import '@/features/system-design/playbook/playbook.css';
import './pages.css';

export function PlaybookPage() {
  const progress = usePlaybookProgress();
  return (
    <div className="page">
      <PageIntro
        eyebrow="Interview playbook"
        title="What to ask, check and say."
        lead="The mindset, the clarifying questions, and the checklists every design should pass. Expand any line for why it matters and a sentence you can say out loud."
      />
      <nav className="pb-nav" aria-label="Sections">
        {playbook.sections.map((s) => (
          <button key={s.id} type="button" className="chip" onClick={() => scrollToId(s.id)}>
            {s.title}
          </button>
        ))}
        {progress.done.size > 0 && (
          <Button variant="ghost" icon="reset" onClick={progress.reset}>
            Clear ticks
          </Button>
        )}
      </nav>
      {playbook.sections.map((section, i) => (
        <PlaybookSectionView key={section.id} section={section} index={i} done={progress.done} onToggle={progress.toggle} />
      ))}
    </div>
  );
}
