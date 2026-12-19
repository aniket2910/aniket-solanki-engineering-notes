import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Select } from '../../../../design-system/form/Field';
import { Icon } from '../../../../design-system/Icon';
import { useAi, useAiTask } from '../../../ai/useAi';
import type { Accomplishment } from '../../model/types';
import { useTracker } from '../../store/useTracker';
import { AiStatus } from './AiStatus';

type Props = { acc: Accomplishment; onBullet: (bullet: string) => void };

/** F7: rewrite the bullet for one job description. It goes into the field; you still press Save. */
export function PolishBullet({ acc, onBullet }: Props) {
  const { on } = useAi();
  const { data } = useTracker();
  const { run, busy, error } = useAiTask<{ bullet: string }>();
  const withJd = data.applications.filter((a) => a.jdText.trim()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const [appId, setAppId] = useState('');
  if (!on) return null;

  const polish = async () => {
    const jd = withJd.find((a) => a.id === appId)?.jdText ?? '';
    const out = await run('polish', { title: acc.title, situation: acc.situation, action: acc.action, result: acc.result, metric: acc.metric, skills: acc.skills, jd });
    if (out) onBullet(out.bullet);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          compact
          className="w-64"
          aria-label="Job description to aim at"
          value={appId}
          options={[{ value: '', label: 'No JD: a strong general bullet' }, ...withJd.map((a) => ({ value: a.id, label: `For ${a.company}${a.role ? `, ${a.role}` : ''}` }))]}
          onChange={setAppId}
        />
        <Button small disabled={busy || !acc.title.trim()} onClick={polish}>
          <Icon name="spark" size={13} />
          Polish with AI
        </Button>
      </div>
      <AiStatus busy={busy} error={error} working="Rewriting…" />
    </div>
  );
}
