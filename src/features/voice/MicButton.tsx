import { motion } from 'motion/react';
import { Icon } from '../../design-system/Icon';
import { cx } from '../../shared/lib/cx';
import type { Speech } from './useSpeech';

type Props = { speech: Speech; label: string; disabled?: boolean };

/** Press and hold to talk; let go to stop. Space and Enter work the same way from the keyboard. */
export function MicButton({ speech, label, disabled }: Props) {
  if (!speech.supported) return null;
  const { listening, start, stop } = speech;
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={listening}
      title={`${label} (hold)`}
      disabled={disabled}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') stop();
      }}
      onBlur={stop}
      className={cx(
        'relative grid size-9 shrink-0 cursor-pointer touch-none select-none place-items-center rounded-full transition-colors duration-150 disabled:cursor-default disabled:opacity-50',
        listening ? 'bg-accent text-surface' : 'border border-line-strong bg-surface text-ink-3 hover:bg-fill hover:text-ink',
      )}
    >
      {listening && (
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full bg-accent"
          initial={{ opacity: 0.4, scale: 1 }}
          animate={{ opacity: 0, scale: 1.7 }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
        />
      )}
      <Icon name="mic" size={16} className="relative" />
    </button>
  );
}

/** What the microphone is hearing, or why it stopped. */
export function Heard({ speech }: { speech: Speech }) {
  if (speech.error) return <p className="text-xs text-danger">{speech.error}</p>;
  if (!speech.listening) return null;
  return <p className="text-xs text-ink-3">{speech.interim ? `“${speech.interim}”` : 'Listening… let go when you are done.'}</p>;
}
