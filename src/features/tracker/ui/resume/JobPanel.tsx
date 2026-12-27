import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import type { ResumeJob } from '../../model/tailor';

type Props = { job: ResumeJob; skills: string[]; onPick: () => void; onClear: () => void };

/** The Job Scout opening this resume is for. The bullets below are ranked by its skills, with or without AI. */
export function JobPanel({ job, skills, onPick, onClear }: Props) {
  return (
    <section aria-label="Resume for a job" className="flex flex-col gap-3 rounded-lg border border-accent bg-accent-soft p-4">
      <div className="flex flex-col gap-1 text-sm">
        <h3 className="font-semibold text-ink">
          Resume for {job.role} at {job.company}
        </h3>
        <p className="text-ink-2">
          {skills.length ? `Your bullets are ranked by the skills this job asks for that you have shown: ${skills.join(', ')}.` : 'None of your bullets name a skill this job asks for, so they are ranked by kind of role.'}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button small variant="primary" onClick={onPick}>
          Pick the best six
        </Button>
        <a href={job.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-2 text-xs font-medium text-accent no-underline hover:underline">
          Open posting
          <Icon name="external" size={12} />
        </a>
        <Button small variant="ghost" onClick={onClear}>
          Stop tailoring to this job
        </Button>
      </div>
    </section>
  );
}
