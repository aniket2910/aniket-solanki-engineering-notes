import { useId } from 'react';
import { conflicts, type Op } from './schedule';

const SPOTS = [[50, 40], [170, 40], [170, 140], [50, 140]] as const;
const R = 20;

/** The precedence graph: one circle for each transaction, one arrow for each conflict direction. */
export function ScheduleGraph({ ops }: { ops: Op[] }) {
  const marker = useId();
  const txs = [...new Set(ops.map((o) => o.tx))].sort();
  const spot = (tx: number) => SPOTS[txs.indexOf(tx)];
  return (
    <svg className="graph" viewBox="0 0 220 180" role="img" aria-label="Precedence graph">
      <defs>
        <marker id={marker} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 8 4 0 8z" className="graph__tip" />
        </marker>
      </defs>
      {conflicts(ops).map((e) => {
        const [x1, y1] = spot(e.from);
        const [x2, y2] = spot(e.to);
        const len = Math.hypot(x2 - x1, y2 - y1);
        const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
        // Bend each arrow to its own side, so a cycle of two shows as two arrows.
        const [mx, my] = [(x1 + x2) / 2 - uy * 26, (y1 + y2) / 2 + ux * 26];
        return <path key={`${e.from}-${e.to}`} className="graph__edge" markerEnd={`url(#${marker})`} d={`M${x1 + ux * R} ${y1 + uy * R} Q${mx} ${my} ${x2 - ux * R} ${y2 - uy * R}`} />;
      })}
      {txs.map((tx) => (
        <g key={tx}>
          <circle className="graph__node" cx={spot(tx)[0]} cy={spot(tx)[1]} r={R} />
          <text x={spot(tx)[0]} y={spot(tx)[1]} className="graph__label">
            T{tx}
          </text>
        </g>
      ))}
    </svg>
  );
}
