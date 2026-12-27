import { motion } from 'motion/react';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { ease } from './motion';

type Props = { text: string; action: string; onAction: () => void; onClose: () => void };

/** A short message with one action, like "Deleted … · Undo", bottom centre. */
export function Toast({ text, action, onAction, onClose }: Props) {
  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease } }}
      exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }}
      className="fixed inset-x-0 bottom-6 z-50 mx-auto flex w-fit max-w-[calc(100vw-2rem)] items-center gap-3 rounded-full bg-surface py-1.5 pr-1.5 pl-5 text-sm text-ink shadow-island"
    >
      <span className="truncate">{text}</span>
      <Button small variant="secondary" onClick={onAction}>
        {action}
      </Button>
      <IconButton icon="close" label="Dismiss" small onClick={onClose} />
    </motion.div>
  );
}
