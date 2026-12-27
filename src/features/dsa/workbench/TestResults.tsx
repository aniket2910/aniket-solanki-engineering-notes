import { motion } from 'motion/react';
import { itemVariants, listVariants } from '../../../design-system/motion';
import type { RunReply } from '../runner/runCode';
import { cx } from '../../../shared/lib/cx';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="break-all">
      <span className="mr-2 text-ink-4">{label}</span>
      <code>{value}</code>
    </div>
  );
}

export function TestResults({ reply }: { reply: RunReply }) {
  if (!reply.ok) return <pre className="overflow-x-auto rounded-m bg-danger/10 p-4 text-xs whitespace-pre-wrap text-danger">{reply.error}</pre>;
  return (
    <motion.div variants={listVariants} initial="hidden" animate="show" className="flex flex-col gap-2">
      {reply.results.map((r) => (
        <motion.details key={r.label} variants={itemVariants} open={!r.pass} className={cx('rounded-m border p-3 text-xs', r.pass ? 'border-line' : 'border-danger/40')}>
          <summary className="cursor-pointer text-sm">
            <span className={r.pass ? 'text-accent' : 'text-danger'}>{r.pass ? '✓' : '✗'}</span> {r.label}
            <span className="text-ink-4"> · {r.ms} ms</span>
          </summary>
          <div className="mt-2 flex flex-col gap-1">
            <Field label="Input" value={r.input} />
            <Field label="Expected" value={r.expected} />
            <Field label="Got" value={r.error ?? r.got} />
            {r.logs.length > 0 && <pre className="mt-1 rounded-sm bg-fill p-2 whitespace-pre-wrap">{r.logs.join('\n')}</pre>}
          </div>
        </motion.details>
      ))}
    </motion.div>
  );
}
