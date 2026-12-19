import { IconButton } from '@/features/system-design/ui/Button';
import { cx } from '@/shared/lib/cx';
import { useCountdown } from '../hooks/useCountdown';

/** 45-minute interview clock with the phase you should be in. */
export function TimerControl() {
  const timer = useCountdown(45);
  return (
    <div className={cx('timer', timer.low && 'is-low')}>
      <IconButton icon={timer.running ? 'pause' : 'play'} label={timer.running ? 'Pause timer' : 'Start timer'} onClick={timer.toggle} />
      <div className="timer__read">
        <span className="timer__clock">{timer.clock}</span>
        <span className="timer__phase">{timer.started ? timer.phase : '45 min round'}</span>
      </div>
      {timer.started && <IconButton icon="reset" label="Reset timer" onClick={timer.reset} />}
    </div>
  );
}
