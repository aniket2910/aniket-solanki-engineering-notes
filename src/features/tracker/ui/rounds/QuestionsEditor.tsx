import { AnimatePresence, motion } from 'motion/react';
import { Button } from '../../../../design-system/Button';
import { SingleChips } from '../../../../design-system/form/Chips';
import { Select, TextInput } from '../../../../design-system/form/Field';
import { Icon } from '../../../../design-system/Icon';
import { IconButton } from '../../../../design-system/IconButton';
import { newId } from '../../model/empty';
import type { Question, Topic } from '../../model/types';
import { TOPIC_OPTIONS, WENT_OPTIONS } from '../options';

type Props = { value: Question[]; defaultTopic: Topic; onChange: (q: Question[]) => void };

/** The questions asked in a round, each tagged with a topic and how you did. Insights add these up. */
export function QuestionsEditor({ value, defaultTopic, onChange }: Props) {
  const patch = (id: string, p: Partial<Question>) => onChange(value.map((q) => (q.id === id ? { ...q, ...p } : q)));
  const add = () => onChange([...value, { id: newId(), text: '', topic: defaultTopic }]);

  return (
    <div className="flex flex-col gap-3">
      <AnimatePresence initial={false}>
        {value.map((q, i) => (
          <motion.div
            key={q.id}
            layout
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-col gap-2 rounded-m border border-line bg-surface p-3"
          >
            <div className="flex items-center gap-2">
              <TextInput
                autoFocus={!q.text}
                aria-label={`Question ${i + 1}`}
                value={q.text}
                onChange={(e) => patch(q.id, { text: e.target.value })}
                placeholder="What did they ask?"
              />
              <IconButton icon="trash" label={`Remove question ${i + 1}`} onClick={() => onChange(value.filter((x) => x.id !== q.id))} small />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select aria-label="Topic" compact className="w-auto" value={q.topic} options={TOPIC_OPTIONS} onChange={(t) => patch(q.id, { topic: t as Topic })} />
              <SingleChips label="How it went" options={WENT_OPTIONS} value={q.went} onChange={(went) => patch(q.id, { went })} />
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      <Button small className="self-start" onClick={add}>
        <Icon name="plus" size={13} />
        Question
      </Button>
    </div>
  );
}
