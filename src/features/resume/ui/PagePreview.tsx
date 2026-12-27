import type { Drawn } from '../draw/drawPage';
import type { Mark } from '../draw/writer';
import type { PageStyle } from '../model/types';

const FAMILY = { serif: "'Times New Roman', Times, serif", sans: 'Helvetica, Arial, sans-serif' };

function Shape({ m, look }: { m: Mark; look: PageStyle }) {
  const color = 'link' in m && m.link && look.blueLinks ? '#1155cc' : '#000';
  if (m.t === 'dot') return <circle cx={m.x} cy={m.y} r={m.r} fill="#000" />;
  if (m.t === 'rule') return <line x1={m.x} x2={m.x + m.w} y1={m.y} y2={m.y} stroke={color} strokeWidth={m.thin ? 0.5 : 0.75} />;
  if (m.t === 'link')
    return (
      <a href={m.href} target="_blank" rel="noreferrer">
        <rect x={m.x} y={m.y} width={m.w} height={m.h} fill="transparent" />
      </a>
    );
  return (
    <text y={m.y} fontSize={m.size} fontWeight={m.bold ? 700 : 400} fill={color}>
      {m.words.map((w, i) => (
        <tspan key={i} x={w.x}>
          {w.text}
        </tspan>
      ))}
    </text>
  );
}

/** The pages exactly as the PDF draws them. */
export function PagePreview({ drawn, look }: { drawn: Drawn; look: PageStyle }) {
  return (
    <div className="flex flex-col gap-4">
      {drawn.pages.map((marks, i) => (
        <svg key={i} viewBox={`0 0 ${drawn.w} ${drawn.h}`} role="img" aria-label={`Resume page ${i + 1} of ${drawn.pages.length}`} fontFamily={FAMILY[look.font]} className="w-full rounded-sm bg-white shadow-island">
          {marks.map((m, k) => (
            <Shape key={k} m={m} look={look} />
          ))}
        </svg>
      ))}
    </div>
  );
}
