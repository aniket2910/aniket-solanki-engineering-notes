// The card's front as a PNG, drawn in the app on a canvas (no server, no screenshot library), at
// twice the on-screen size so it stays sharp when attached to a profile, an email or a message.

import type { CardData, Finish } from '../model/card';

const W = 1400;
const H = 800;
const PAD = 84;

type Paint = { stops: [number, string][]; glow?: [number, number, string][]; ink: string; sub: string; chip: string; chipRing: string; rule: string; ring: string };

const PAINT: Record<Finish, Paint> = {
  graphite: { stops: [[0, '#2c3139'], [0.42, '#15181d'], [0.68, '#0b0d10'], [1, '#272b32']], ink: '#ffffff', sub: 'rgba(255,255,255,0.6)', chip: 'rgba(255,255,255,0.07)', chipRing: 'rgba(255,255,255,0.14)', rule: 'rgba(255,255,255,0.28)', ring: 'rgba(255,255,255,0.35)' },
  aurora: {
    stops: [[0, '#0c2a1f'], [1, '#0a1824']],
    glow: [[0.08, 0, '#3c9b70'], [1, 1, '#2a5d9c']],
    ink: '#ffffff',
    sub: 'rgba(255,255,255,0.65)',
    chip: 'rgba(255,255,255,0.09)',
    chipRing: 'rgba(255,255,255,0.16)',
    rule: 'rgba(242,193,78,0.75)',
    ring: 'rgba(242,193,78,0.7)',
  },
  ivory: { stops: [[0, '#fcf9f2'], [0.6, '#f3ecdc'], [1, '#ece2cb']], ink: '#1f1c16', sub: 'rgba(31,28,22,0.6)', chip: 'rgba(31,28,22,0.05)', chipRing: 'rgba(176,141,58,0.4)', rule: 'rgba(176,141,58,0.85)', ring: 'rgba(176,141,58,0.75)' },
};

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Draws the front of the card and returns it as a PNG file. */
export async function cardPng(d: CardData, f: Finish): Promise<Blob> {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = c.getContext('2d')!;
  const p = PAINT[f];
  const font = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif';
  await document.fonts?.ready;

  pill(ctx, 0, 0, W, H, 44);
  ctx.clip();
  const g = ctx.createLinearGradient(0, 0, W, H);
  p.stops.forEach(([at, col]) => g.addColorStop(at, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (const [gx, gy, col] of p.glow ?? []) {
    const r = ctx.createRadialGradient(gx * W, gy * H, 0, gx * W, gy * H, W * 0.6);
    r.addColorStop(0, col);
    r.addColorStop(1, 'transparent');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, W, H);
  }
  const sheen = ctx.createRadialGradient(W * 0.3, H * 0.2, 0, W * 0.3, H * 0.2, W * 0.45);
  sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
  sheen.addColorStop(1, 'transparent');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  // Monogram and the line at the top right.
  ctx.strokeStyle = p.ring;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(PAD + 44, PAD + 44, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 32px ${font}`;
  ctx.fillText(d.initials, PAD + 44, PAD + 46);
  ctx.textAlign = 'right';
  ctx.fillStyle = p.sub;
  ctx.font = `500 20px ${font}`;
  ctx.letterSpacing = '6px';
  if (d.years) ctx.fillText(`${d.years} experience`.toUpperCase(), W - PAD + 6, PAD + 20);
  ctx.letterSpacing = '0px';

  // Name, headline, rule.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = p.ink;
  ctx.font = `600 68px ${font}`;
  ctx.fillText(d.name, PAD, 500, W - PAD * 2);
  ctx.fillStyle = p.sub;
  ctx.font = `400 30px ${font}`;
  ctx.fillText(`${d.headline}${d.company ? ` · ${d.company}` : ''}`, PAD, 552, W - PAD * 2);
  const rule = ctx.createLinearGradient(PAD, 0, W - PAD, 0);
  rule.addColorStop(0, 'transparent');
  rule.addColorStop(0.5, p.rule);
  rule.addColorStop(1, 'transparent');
  ctx.fillStyle = rule;
  ctx.fillRect(PAD, 612, W - PAD * 2, 2);

  // Stack chips, and the location at the bottom right.
  ctx.font = `500 24px ${font}`;
  const right = d.location ? ctx.measureText(d.location).width + 40 : 0;
  let x = PAD;
  for (const s of d.stack) {
    const w = ctx.measureText(s).width + 40;
    if (x + w > W - PAD - right) break;
    pill(ctx, x, 664, w, 48, 24);
    ctx.fillStyle = p.chip;
    ctx.fill();
    ctx.strokeStyle = p.chipRing;
    ctx.stroke();
    ctx.fillStyle = p.ink;
    ctx.fillText(s, x + 20, 697);
    x += w + 12;
  }
  if (d.location) {
    ctx.textAlign = 'right';
    ctx.fillStyle = p.sub;
    ctx.fillText(d.location, W - PAD, 697);
  }
  return new Promise((done, fail) => c.toBlob((b) => (b ? done(b) : fail(new Error('Could not draw the card'))), 'image/png'));
}
