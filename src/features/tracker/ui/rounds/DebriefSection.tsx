import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { FormSection } from '../../../../design-system/Drawer';
import { Icon } from '../../../../design-system/Icon';
import { TextArea } from '../../../../design-system/form/Field';
import { useAi, useAiTask } from '../../../ai/useAi';
import { Heard, MicButton } from '../../../voice/MicButton';
import { joinSpoken } from '../../../voice/joinSpoken';
import { useSpeech } from '../../../voice/useSpeech';
import { fromDebrief } from '../../model/aiEdits';
import { ROUND_KIND } from '../../model/rounds';
import type { Debrief, Round } from '../../model/types';
import { AiStatus } from '../ai/AiStatus';

type Props = { round: Round; onRound: (r: Round) => void };

/** G2: talk the round through straight after it. With AI it fills in the round below; without, it
 *  goes into your reflection. Either way nothing is saved until you press Save. */
export function DebriefSection({ round, onRound }: Props) {
  const { on } = useAi();
  const { run, busy, error } = useAiTask<Debrief>();
  const [said, setSaid] = useState('');
  const speech = useSpeech((t) => setSaid((s) => joinSpoken(s, t)));
  if (!on && !speech.supported) return null;

  const fill = async () => {
    const d = await run('debrief', { transcript: said, kind: ROUND_KIND[round.kind] });
    if (d) {
      onRound(fromDebrief(round, d));
      setSaid('');
    }
  };
  const keep = () => {
    onRound({ ...round, reflection: round.reflection.trim() ? `${round.reflection.trim()}\n\n${said.trim()}` : said.trim() });
    setSaid('');
  };

  return (
    <FormSection title="Debrief">
      <p className="text-sm text-ink-3">
        Hold the mic and talk it through: what they asked, how each part went, what they said. {on ? 'It becomes the notes below for you to check.' : 'It goes into your reflection.'}
      </p>
      <div className="flex items-start gap-2">
        <TextArea aria-label="Debrief" className="min-h-20" value={said} disabled={busy} onChange={(e) => setSaid(e.target.value)} placeholder={speech.supported ? 'Hold the mic, or type here' : 'Type or paste it here'} />
        <MicButton speech={speech} label="Speak your debrief" disabled={busy} />
      </div>
      <Heard speech={speech} />
      <div className="flex flex-wrap gap-2">
        {on && (
          <Button small onClick={() => void fill()} disabled={busy || !said.trim()}>
            <Icon name="spark" size={13} />
            Fill in the round
          </Button>
        )}
        <Button small variant="ghost" onClick={keep} disabled={busy || !said.trim()}>
          Add to reflection
        </Button>
      </div>
      <AiStatus busy={busy} error={error} working="Writing up the round…" />
      {speech.supported && <p className="text-xs text-ink-4">Your browser turns speech into text. Chrome and Edge do that on their own servers.</p>}
    </FormSection>
  );
}
