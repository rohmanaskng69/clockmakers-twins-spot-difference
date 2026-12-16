'use strict';
/* Boot + input: mouse (either twin), full keyboard play, buttons.
   The whole game is completable with arrows + Enter alone. */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
window.__consoleErrors = [];
window.addEventListener('error', e => window.__consoleErrors.push(String(e.message)));

function toStage(ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * W / r.width,
    y: (ev.clientY - r.top) * H / r.height,
  };
}
function panelAt(x, y) {
  if (y < PANEL_Y || y > PANEL_Y + PANEL_H) return -1;
  for (let p = 0; p < 2; p++)
    if (x >= PANEL_X[p] && x <= PANEL_X[p] + PANEL_W) return p;
  return -1;
}
canvas.addEventListener('mousemove', ev => {
  const { x, y } = toStage(ev);
  G.mouse = { x, y, panel: panelAt(x, y) };
});
canvas.addEventListener('click', ev => {
  AudioBox.unlock();
  const { x, y } = toStage(ev);
  for (const b of BUTTONS) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      if (b.id === 'hint') useHint();
      else if (b.id === 'loupe') G.loupe = !G.loupe;
      else if (b.id === 'menu') G.screen = 'title';
      else if (b.id === 'next') startLevel(Math.min(LEVELS - 1, G.level + 1));
      else if (b.id === 'replay') startLevel(G.level);
      else if (b.id.startsWith('level:')) {
        const lv = Number(b.id.slice(6));
        if (lv < G.unlocked) { G.score = 0; startLevel(lv); }
      }
      return;
    }
  }
  const panel = panelAt(x, y);
  if (panel >= 0 && G.screen === 'play')
    poke(x - PANEL_X[panel], y - PANEL_Y, panel);
});
canvas.addEventListener('keydown', ev => {
  const k = ev.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(k)) ev.preventDefault();
  AudioBox.unlock();
  if (k === 'h' || k === 'H') useHint();
  else if (k === 'm' || k === 'M') G.loupe = !G.loupe;
  else if (k === 's' || k === 'S') AudioBox.toggleMute();
  else if (k === 'r' || k === 'R') { if (G.screen === 'play') startLevel(G.level); }
  else if (k === 'Escape') G.screen = 'title';
  else if (k === ' ') G.flicker = true;
  else if (k === 'Tab') { G.cursor.panel = 1 - G.cursor.panel; G.cursor.visible = true; }
  else if (k.startsWith('Arrow')) {
    G.cursor.visible = true;
    const step = ev.shiftKey ? 6 : 22;
    if (k === 'ArrowLeft') G.cursor.x -= step;
    if (k === 'ArrowRight') G.cursor.x += step;
    if (k === 'ArrowUp') G.cursor.y -= step;
    if (k === 'ArrowDown') G.cursor.y += step;
    G.cursor.x = Math.max(8, Math.min(PANEL_W - 8, G.cursor.x));
    G.cursor.y = Math.max(8, Math.min(PANEL_H - 8, G.cursor.y));
  } else if (k === 'Enter') {
    if (G.screen === 'title') { G.score = 0; startLevel(Math.min(G.unlocked - 1, LEVELS - 1)); }
    else if (G.screen === 'complete') startLevel(Math.min(LEVELS - 1, G.level + 1));
    else if (G.screen === 'finale') G.screen = 'title';
    else if (G.cursor.visible) poke(G.cursor.x, G.cursor.y, G.cursor.panel);
  }
});
canvas.addEventListener('keyup', ev => { if (ev.key === ' ') G.flicker = false; });

/* fit the fixed stage into the window, keeping aspect */
function fit() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = Math.floor(W * s) + 'px';
  canvas.style.height = Math.floor(H * s) + 'px';
}
window.addEventListener('resize', fit);
fit();
canvas.focus();

const shotMode = new URLSearchParams(location.search).get('shot');
const staged = shotMode ? stageShot(shotMode) : false;
if (!staged) {
  const s = levelDiffs(0);
  G.scene = s.scene; G.diffs = s.diffs; G.screen = 'title';
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(1 / 30, (now - last) / 1000);
  last = now;
  if (!staged) stepState(dt); else G.t += 0;   // staged shots hold one exact frame
  render(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__GAME__ = { G, startLevel, poke, useHint, remaining };
