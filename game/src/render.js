'use strict';
/* Renderer: brass-and-walnut stage, twin panels, HUD with the remaining
   counter always on screen, found rings on BOTH twins, tiered-hint
   overlays, magnifying loupe, flicker-compare and particle juice. */
const BUTTONS = [];               // rebuilt every frame: {id,x,y,w,h,label}
function button(c, id, x, y, w, h, label, active) {
  BUTTONS.push({ id, x, y, w, h });
  c.fillStyle = active ? '#e8b34b' : 'rgba(247,234,210,.12)';
  rr(c, x, y, w, h, h / 2); c.fill();
  c.strokeStyle = 'rgba(232,179,75,.75)'; c.lineWidth = 1.6; rr(c, x, y, w, h, h / 2); c.stroke();
  c.fillStyle = active ? '#33200e' : CREAM;
  c.font = '600 15px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(label, x + w / 2, y + h / 2 + 1);
}
function fmtTime(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return m + ':' + String(ss).padStart(2, '0');
}

function drawPanel(c, panel) {
  const x = PANEL_X[panel];
  const shakeX = G.shake > 0.3 ? (hash01(Math.floor(G.t * 60)) - 0.5) * G.shake : 0;
  c.save();
  c.translate(shakeX, 0);
  /* brass frame */
  c.fillStyle = '#2e1d0e'; rr(c, x - 7, PANEL_Y - 7, PANEL_W + 14, PANEL_H + 14, 12); c.fill();
  c.strokeStyle = BRASS_D; c.lineWidth = 2.5; rr(c, x - 7, PANEL_Y - 7, PANEL_W + 14, PANEL_H + 14, 12); c.stroke();
  c.save();
  rr(c, x, PANEL_Y, PANEL_W, PANEL_H, 7); c.clip();
  c.translate(x, PANEL_Y);
  const mutated = panel === 1 || (G.flicker && Math.floor(G.t / 0.45) % 2 === 1);
  const M = mutated ? new Set(G.diffs.map(d => d.id)) : new Set();
  G.scene.paint(c, M, G.t);
  /* hint quadrant wash */
  if (G.hintTier >= 2 && G.hintTarget && G.t < G.hintUntil) {
    const d = G.diffs.find(v => v.id === G.hintTarget);
    if (d && !G.found.has(d.id)) {
      c.fillStyle = 'rgba(232,179,75,.16)';
      c.fillRect(d.x < PANEL_W / 2 ? 0 : PANEL_W / 2, d.y < PANEL_H / 2 ? 0 : PANEL_H / 2,
        PANEL_W / 2, PANEL_H / 2);
      c.strokeStyle = 'rgba(232,179,75,.8)'; c.lineWidth = 2.5;
      c.setLineDash([9, 7]);
      c.strokeRect(d.x < PANEL_W / 2 ? 3 : PANEL_W / 2 + 3, d.y < PANEL_H / 2 ? 3 : PANEL_H / 2 + 3,
        PANEL_W / 2 - 6, PANEL_H / 2 - 6);
      c.setLineDash([]);
    }
  }
  /* found rings on both twins: white inner, mint outer, tick badge */
  for (const d of G.diffs) {
    if (!G.found.has(d.id)) continue;
    c.beginPath(); c.arc(d.x, d.y, 30, 0, 6.2832);
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 7; c.stroke();
    c.beginPath(); c.arc(d.x, d.y, 30, 0, 6.2832);
    c.strokeStyle = FOUND; c.lineWidth = 3.6; c.stroke();
    circ(c, d.x + 22, d.y - 22, 10, FOUND);
    line(c, d.x + 17, d.y - 22, d.x + 21, d.y - 18, '#0c3527', 3);
    line(c, d.x + 21, d.y - 18, d.x + 28, d.y - 27, '#0c3527', 3);
  }
  /* pop ring on the freshest find */
  for (const r of G.rings) {
    const k = (G.t - r.born) / 0.55;
    c.beginPath(); c.arc(r.x, r.y, 30 + k * 34, 0, 6.2832);
    c.strokeStyle = 'rgba(46,230,168,' + (0.85 * (1 - k)).toFixed(3) + ')';
    c.lineWidth = 4; c.stroke();
  }
  /* tier-3 hint pulse */
  if (G.hintTier >= 3 && G.hintTarget && G.t < G.hintUntil) {
    const d = G.diffs.find(v => v.id === G.hintTarget);
    if (d && !G.found.has(d.id)) {
      const r = 34 + Math.sin(G.t * 6) * 7;
      c.beginPath(); c.arc(d.x, d.y, r, 0, 6.2832);
      c.strokeStyle = BRASS; c.lineWidth = 4; c.stroke();
      c.beginPath(); c.arc(d.x, d.y, r + 9, 0, 6.2832);
      c.strokeStyle = 'rgba(232,179,75,.45)'; c.lineWidth = 2.5; c.stroke();
    }
  }
  /* wrong-click X */
  for (const m of G.wrongMarks) {
    if (m.panel !== panel) continue;
    const a = 1 - (G.t - m.born) / 0.8;
    c.globalAlpha = a;
    line(c, m.x - 13, m.y - 13, m.x + 13, m.y + 13, WRONG, 6);
    line(c, m.x + 13, m.y - 13, m.x - 13, m.y + 13, WRONG, 6);
    c.globalAlpha = 1;
  }
  /* keyboard cursor */
  if (G.cursor.visible && G.cursor.panel === panel && G.screen === 'play') {
    c.beginPath(); c.arc(G.cursor.x, G.cursor.y, 24, 0, 6.2832);
    c.strokeStyle = BRASS; c.lineWidth = 3; c.stroke();
    line(c, G.cursor.x - 34, G.cursor.y, G.cursor.x - 14, G.cursor.y, BRASS, 3);
    line(c, G.cursor.x + 14, G.cursor.y, G.cursor.x + 34, G.cursor.y, BRASS, 3);
    line(c, G.cursor.x, G.cursor.y - 34, G.cursor.x, G.cursor.y - 14, BRASS, 3);
    line(c, G.cursor.x, G.cursor.y + 14, G.cursor.x, G.cursor.y + 34, BRASS, 3);
    circ(c, G.cursor.x, G.cursor.y, 3, BRASS);
  }
  c.restore();
  /* panel caption */
  c.fillStyle = 'rgba(247,234,210,.85)';
  c.font = 'italic 600 15px Georgia, serif'; c.textAlign = 'center';
  c.fillText(panel === 0 ? (G.flicker ? '◐ flicker-compare' : 'the original') : 'the twin — something changed',
    x + PANEL_W / 2, PANEL_Y - 16);
  c.restore();
}

function drawLoupe(c) {
  if (!G.loupe || G.mouse.panel < 0 || G.screen !== 'play') return;
  const panel = G.mouse.panel;
  const lx = G.mouse.x - PANEL_X[panel], ly = G.mouse.y - PANEL_Y;
  const R = 84, Z = 1.9;
  c.save();
  c.beginPath(); c.arc(G.mouse.x, G.mouse.y, R, 0, 6.2832); c.clip();
  c.translate(G.mouse.x, G.mouse.y); c.scale(Z, Z);
  c.translate(-lx, -ly);
  const M = panel === 1 ? new Set(G.diffs.map(d => d.id)) : new Set();
  G.scene.paint(c, M, G.t);
  c.restore();
  c.beginPath(); c.arc(G.mouse.x, G.mouse.y, R, 0, 6.2832);
  c.strokeStyle = BRASS; c.lineWidth = 5; c.stroke();
  c.beginPath(); c.arc(G.mouse.x, G.mouse.y, R + 5, 0, 6.2832);
  c.strokeStyle = '#5a3a1e'; c.lineWidth = 3; c.stroke();
  line(c, G.mouse.x + R * 0.72, G.mouse.y + R * 0.72, G.mouse.x + R * 1.12, G.mouse.y + R * 1.12, '#5a3a1e', 13);
  c.fillStyle = BRASS; c.font = '700 14px Georgia, serif'; c.textAlign = 'center';
  c.fillText('1.9×', G.mouse.x, G.mouse.y - R - 12);
}

function drawHUD(c) {
  BUTTONS.length = 0;
  c.fillStyle = CREAM; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.font = '700 27px Georgia, serif';
  c.fillText("The Clockmaker's Twins", 36, 30);
  c.font = 'italic 15px Georgia, serif'; c.fillStyle = 'rgba(247,234,210,.75)';
  c.fillText(G.scene ? ('Level ' + (G.level + 1) + ' · ' + G.scene.name + ' — ' + G.scene.sub) : '', 36, 58);
  /* remaining counter: the plan of the hunt, big and central */
  const left = remaining();
  c.fillStyle = left > 0 ? '#8c2440' : '#1f7a5e';
  rr(c, 552, 12, 176, 62, 31); c.fill();
  c.strokeStyle = BRASS; c.lineWidth = 2.5; rr(c, 552, 12, 176, 62, 31); c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center';
  c.font = '800 34px Georgia, serif';
  c.fillText(left + ' LEFT', 640, 38);
  c.font = '600 12px Georgia, serif'; c.fillStyle = 'rgba(255,255,255,.85)';
  c.fillText(G.found.size + ' of ' + G.diffs.length + ' found', 640, 62);
  /* score / combo / timer */
  c.textAlign = 'right'; c.fillStyle = CREAM;
  c.font = '700 24px Georgia, serif';
  c.fillText(G.score.toLocaleString('en-US'), 1244, 28);
  c.font = '600 14px Georgia, serif'; c.fillStyle = 'rgba(247,234,210,.8)';
  c.fillText('score · combo ×' + Math.max(1, G.combo) + ' · ' + fmtTime(G.elapsed) +
    (G.mistakes ? ' · ' + G.mistakes + ' miss' + (G.mistakes > 1 ? 'es' : '') : ''), 1244, 54);
  if (G.screen === 'play') {
    button(c, 'hint', 896, 630, 128, 34, 'Hint (H)');
    button(c, 'loupe', 1034, 630, 128, 34, 'Loupe (M)', G.loupe);
    button(c, 'menu', 1172, 630, 72, 34, 'Menu');
  }
  /* progress dots */
  const n = G.diffs.length, dx0 = 640 - (n - 1) * 15;
  for (let i = 0; i < n; i++) {
    circ(c, dx0 + i * 30, 90, 8, i < G.found.size ? FOUND : 'rgba(247,234,210,.22)');
    if (i < G.found.size) {
      line(c, dx0 + i * 30 - 3.5, 90, dx0 + i * 30 - 1, 93, '#0c3527', 2.2);
      line(c, dx0 + i * 30 - 1, 93, dx0 + i * 30 + 4.5, 86.5, '#0c3527', 2.2);
    }
  }
  /* footer: message + controls */
  c.textAlign = 'left'; c.textBaseline = 'middle';
  if (G.t < G.messageUntil) {
    c.font = 'italic 600 19px Georgia, serif'; c.fillStyle = '#ffd98a';
    c.fillText(G.message, 36, 648);
  }
  c.font = '14px Georgia, serif'; c.fillStyle = 'rgba(247,234,210,.62)';
  c.fillText('Click a difference in either picture · Arrows + Enter · Tab switches twin · H hint · M loupe · hold Space to flicker-compare · R restart',
    36, 686);
  c.textAlign = 'right';
  c.fillText(AudioBox.muted ? 'sound off (S)' : 'sound on (S)', 1244, 686);
}

function drawOverlayCard(c, title, lines) {
  c.fillStyle = 'rgba(16,9,5,.62)'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#2b1c10'; rr(c, 340, 168, 600, 384, 18); c.fill();
  c.strokeStyle = BRASS; c.lineWidth = 3; rr(c, 340, 168, 600, 384, 18); c.stroke();
  c.fillStyle = CREAM; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '700 40px Georgia, serif';
  c.fillText(title, 640, 226);
  c.font = '17px Georgia, serif'; c.fillStyle = 'rgba(247,234,210,.88)';
  lines.forEach((s, i) => c.fillText(s, 640, 282 + i * 27));
}

function render(c) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241610'); g.addColorStop(0.55, '#1d120b'); g.addColorStop(1, '#140c07');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) {                       // dust motes in lamplight
    const mx = hash01(i * 23 + 2) * W, my = (hash01(i * 41 + 6) * H + G.t * 7) % H;
    c.globalAlpha = 0.05 + 0.1 * Math.abs(Math.sin(G.t * 0.7 + i));
    circ(c, mx, my, 1.8, '#ffd98a');
  }
  c.globalAlpha = 1;
  if (!G.scene) { const s = levelDiffs(0); G.scene = s.scene; G.diffs = s.diffs; }
  drawPanel(c, 0); drawPanel(c, 1);
  for (const p of G.particles) {
    c.globalAlpha = Math.max(0, p.life);
    circ(c, p.x, p.y, p.size, p.col);
  }
  c.globalAlpha = 1;
  drawLoupe(c);
  drawHUD(c);
  if (G.screen === 'title') {
    drawOverlayCard(c, "The Clockmaker's Twins", [
      'Every room in the old house has a twin —',
      'and in each twin, a few things quietly changed.',
      'Find every difference. Click either picture.',
      '12 levels · 3 rooms · hints, loupe & flicker-compare',
    ]);
    for (let i = 0; i < LEVELS; i++) {
      const bx = 404 + (i % 6) * 82, by = 408 + Math.floor(i / 6) * 58;
      const open = i < G.unlocked;
      BUTTONS.push({ id: 'level:' + i, x: bx, y: by, w: 70, h: 46 });
      c.fillStyle = open ? 'rgba(232,179,75,.2)' : 'rgba(247,234,210,.06)';
      rr(c, bx, by, 70, 46, 10); c.fill();
      c.strokeStyle = open ? BRASS : 'rgba(247,234,210,.25)'; c.lineWidth = 1.8;
      rr(c, bx, by, 70, 46, 10); c.stroke();
      c.fillStyle = open ? CREAM : 'rgba(247,234,210,.4)';
      c.font = '700 19px Georgia, serif'; c.textAlign = 'center';
      c.fillText(open ? String(i + 1) : '🔒', bx + 35, by + 19);
      const st = G.stars[i] || 0;
      c.font = '13px Georgia, serif'; c.fillStyle = BRASS;
      c.fillText(st ? '★'.repeat(st) : '', bx + 35, by + 37);
    }
  } else if (G.screen === 'complete' || G.screen === 'finale') {
    const finale = G.screen === 'finale';
    drawOverlayCard(c, finale ? 'The house is itself again' : 'Room restored!',
      finale
        ? ['All 12 rooms match their twins once more.',
           'Total score ' + G.totalScore.toLocaleString('en-US') + ' · best combo ×' + G.bestCombo,
           '★'.repeat(G.lastStars || 1) + '  on the final room']
        : [G.scene.name + ' — every difference found.',
           'Score ' + G.score.toLocaleString('en-US') + '  (time bonus +' + (G.lastBonus || 0) + ')',
           '★'.repeat(G.lastStars || 1) + '☆'.repeat(3 - (G.lastStars || 1)) +
             '   ·   ' + G.mistakes + ' misses · ' + G.hintsUsed + ' hints · ' + fmtTime(G.elapsed)]);
    if (!finale) button(c, 'next', 520, 452, 240, 48, 'Next room →');
    else button(c, 'menu', 520, 452, 240, 48, 'Back to the hall');
    button(c, 'replay', 520, 512, 240, 40, 'Replay this room');
  }
}
