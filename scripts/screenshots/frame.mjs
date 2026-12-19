// Wraps a raw page capture in a frame, so the README shows which version is which:
// a browser tab with an address bar for the web app, a Mac window with traffic lights for desktop.

const DOTS = `<span class="d r"></span><span class="d y"></span><span class="d g"></span>`;

export function frameHtml({ image, mode, theme, url, width, height }) {
  const dark = theme !== 'light';
  const bar = mode === 'web'
    ? `<div class="bar">${DOTS}<div class="addr">${url}</div></div>`
    : `<div class="lights">${DOTS}</div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html, body { margin: 0; background: transparent; }
    .stage { padding: 40px; display: inline-block; background: ${dark ? '#1c1d21' : '#e9e9ec'}; }
    .win { position: relative; width: ${width}px; border-radius: 12px; overflow: hidden;
      box-shadow: 0 0 0 1px rgba(127,127,127,.28), 0 24px 60px rgba(0,0,0,.35); }
    .bar { height: 40px; display: flex; align-items: center; gap: 8px; padding: 0 14px;
      background: ${dark ? '#26272b' : '#f1f1f3'}; border-bottom: 1px solid ${dark ? '#333' : '#ddd'}; }
    .addr { margin-left: 70px; flex: 0 1 520px; height: 24px; border-radius: 6px; font: 12px -apple-system, sans-serif;
      display: flex; align-items: center; padding: 0 12px; color: ${dark ? '#aaa' : '#555'};
      background: ${dark ? '#1a1a1d' : '#fff'}; }
    .lights { position: absolute; left: 18px; top: 13px; display: flex; gap: 8px; }
    .d { width: 12px; height: 12px; border-radius: 50%; display: inline-block; }
    .r { background: #ff5f57; } .y { background: #febc2e; } .g { background: #28c840; }
    img { display: block; width: ${width}px; height: ${height}px; }
  </style></head><body><div class="stage"><div class="win">${bar}<img src="${image}"></div></div></body></html>`;
}
