'use strict';
/* Three hand-painted rooms, each drawn from ONE source of truth.
   paint(ctx, M, t) draws the room; M is the set of active mutation ids for
   the right-hand twin (empty for the left). A declared difference is the
   only thing that can differ between the twins — no rendering accidents.
   Colour changes also change lightness, so they survive a grayscale check.
   Panel-local coordinates: 580 x 500. Every difference sits 80px+ from
   every other, so a click can never be ambiguous. */

/* ---------- little painting helpers ---------- */
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r); c.closePath();
}
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = fill; c.fill(); }
function ell(c, x, y, rx, ry, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); c.fillStyle = fill; c.fill();
}
function line(c, x1, y1, x2, y2, col, w) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = col; c.lineWidth = w || 2; c.lineCap = 'round'; c.stroke();
}
function grad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  for (const [o, col] of stops) g.addColorStop(o, col);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function gear(c, x, y, r, teeth, col, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.fillStyle = col;
  for (let i = 0; i < teeth; i++) {
    c.save(); c.rotate(i / teeth * 6.2832);
    c.fillRect(-r * 0.16, -r * 1.18, r * 0.32, r * 0.42); c.restore();
  }
  c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.fill();
  c.globalCompositeOperation = 'destination-out';
  c.beginPath(); c.arc(0, 0, r * 0.42, 0, 6.2832); c.fill();
  c.globalCompositeOperation = 'source-over';
  circ(c, 0, 0, r * 0.2, col);
  c.restore();
}
function star4(c, x, y, r, col) {
  c.beginPath();
  c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y);
  c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.fillStyle = col; c.fill();
}
function bookRow(c, x, y, n, seed, tall) {
  const cols = ['#a63d2f', '#2f6f6a', '#d9a441', '#4a5d9e', '#7a4a8c', '#3e7a3a', '#c46a2d', '#8c2f4a'];
  let bx = x;
  for (let i = 0; i < n; i++) {
    const w = 13 + hash01(seed + i * 7) * 8, h = (tall || 52) * (0.82 + hash01(seed + i * 13) * 0.3);
    c.fillStyle = cols[(seed + i) % cols.length];
    rr(c, bx, y - h, w, h, 2); c.fill();
    c.fillStyle = 'rgba(255,240,200,.55)'; c.fillRect(bx + 2, y - h + 6, w - 4, 3);
    bx += w + 2.5;
  }
  return bx;
}
function bottle(c, x, y, h, col) {
  c.fillStyle = col;
  rr(c, x - 11, y - h, 22, h, 6); c.fill();
  c.fillRect(x - 4.5, y - h - 13, 9, 15);
  c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, x - 7, y - h + 7, 5, h - 18, 2.5); c.fill();
  c.fillStyle = '#f3e3bd'; rr(c, x - 8, y - h * 0.55, 16, 15, 2); c.fill();
}
function plant(c, x, y, s, potCol) {
  c.fillStyle = potCol;
  c.beginPath(); c.moveTo(x - 20 * s, y - 26 * s); c.lineTo(x + 20 * s, y - 26 * s);
  c.lineTo(x + 14 * s, y); c.lineTo(x - 14 * s, y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x - 20 * s, y - 26 * s, 40 * s, 6 * s);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.42, len = (38 + hash01(i * 31 + x) * 22) * s;
    const tx = x + Math.cos(a) * len, ty = y - 24 * s + Math.sin(a) * len;
    line(c, x, y - 24 * s, tx, ty, '#2e6b34', 3 * s);
    ell(c, tx, ty, 10 * s, 5.5 * s, i % 2 ? '#3f9142' : '#57b04e');
  }
}
function cat(c, x, y, col) {
  ell(c, x, y, 30, 15, col);                       // curled body
  circ(c, x - 24, y - 8, 13, col);                 // head
  c.fillStyle = col;
  c.beginPath(); c.moveTo(x - 34, y - 16); c.lineTo(x - 31, y - 27); c.lineTo(x - 24, y - 18); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(x - 20, y - 18); c.lineTo(x - 14, y - 27); c.lineTo(x - 11, y - 15); c.closePath(); c.fill();
  c.beginPath(); c.arc(x + 26, y - 4, 15, -0.4, 2.2); c.strokeStyle = col; c.lineWidth = 6; c.stroke();
  line(c, x - 30, y - 8, x - 25, y - 8, '#3a2a1a', 2);   // closed eye
  line(c, x - 20, y - 8, x - 15, y - 8, '#3a2a1a', 2);
}
function lampShade(c, x, y, col, striped) {
  c.beginPath(); c.moveTo(x - 17, y - 34); c.lineTo(x + 17, y - 34);
  c.lineTo(x + 30, y); c.lineTo(x - 30, y); c.closePath();
  c.fillStyle = col; c.fill();
  if (striped) {
    c.save(); c.clip(); c.fillStyle = 'rgba(70,30,10,.45)';
    for (let i = -2; i <= 2; i++) c.fillRect(x + i * 13 - 3, y - 36, 6, 38);
    c.restore();
  }
  const g = c.createRadialGradient(x, y + 6, 2, x, y + 6, 62);
  g.addColorStop(0, 'rgba(255,205,110,.5)'); g.addColorStop(1, 'rgba(255,205,110,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y + 6, 62, 0, 6.2832); c.fill();
}
function clockFace(c, x, y, r, hourA, minA) {
  circ(c, x, y, r, '#5a3a1e'); circ(c, x, y, r - 7, '#f7ead2');
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.2832, big = i % 3 === 0;
    line(c, x + Math.sin(a) * r * 0.8, y - Math.cos(a) * r * 0.8,
      x + Math.sin(a) * r * (big ? 0.62 : 0.7), y - Math.cos(a) * r * (big ? 0.62 : 0.7),
      '#4a3018', big ? Math.max(2, r * 0.07) : 1.6);
  }
  line(c, x, y, x + Math.sin(hourA) * r * 0.48, y - Math.cos(hourA) * r * 0.48, '#33200e', 6);
  line(c, x, y, x + Math.sin(minA) * r * 0.72, y - Math.cos(minA) * r * 0.72, '#33200e', 4);
  circ(c, x, y, 5, '#9a6b1e');
}

/* ================= 1 · THE CLOCKMAKER'S ATELIER ================= */
function paintAtelier(c, M, t) {
  grad(c, 0, 0, 580, 500, [[0, '#6b4630'], [0.62, '#7d543a'], [1, '#5a3a26']]);
  for (let i = 0; i < 9; i++) {                       // wall planks
    c.fillStyle = i % 2 ? 'rgba(255,220,170,.045)' : 'rgba(0,0,0,.06)';
    c.fillRect(i * 66, 0, 66, 402);
  }
  grad(c, 0, 402, 580, 98, [[0, '#4c3018'], [1, '#38220f']]);   // floor
  for (let i = 0; i < 7; i++) line(c, 0, 416 + i * 14, 580, 416 + i * 14, 'rgba(0,0,0,.35)', 2);
  /* arched window, night outside */
  c.save();
  c.beginPath(); c.moveTo(404, 228); c.lineTo(404, 108);
  c.arc(472, 108, 68, Math.PI, 0); c.lineTo(540, 228); c.closePath(); c.clip();
  grad(c, 404, 36, 136, 196, [[0, '#16264d'], [1, '#2c4472']]);
  for (let i = 0; i < 26; i++) {
    const sx = 410 + hash01(i * 17 + 3) * 124, sy = 48 + hash01(i * 29 + 5) * 165;
    c.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + i));
    circ(c, sx, sy, 1.6, '#fff6d8');
  }
  c.globalAlpha = 1;
  circ(c, 508, 82, 19, '#f6e7bb'); circ(c, 500, 76, 16, '#1d3260');   // crescent moon
  if (M.has('a-star')) star4(c, 438, 118, 13, '#ffe98a');             // extra bright star
  c.restore();
  c.strokeStyle = '#3d2712'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(404, 228); c.lineTo(404, 108); c.arc(472, 108, 68, Math.PI, 0);
  c.lineTo(540, 228); c.stroke();
  line(c, 472, 42, 472, 228, '#3d2712', 6); line(c, 404, 158, 540, 158, '#3d2712', 6);
  c.fillStyle = '#4c3018'; rr(c, 394, 226, 156, 13, 4); c.fill();      // sill
  if (M.has('a-bird')) {                                              // extra bird on sill
    ell(c, 446, 212, 15, 11, '#4a90c4'); circ(c, 458, 202, 8.5, '#5aa5d8');
    c.fillStyle = '#e8a33d'; c.beginPath(); c.moveTo(465, 202); c.lineTo(474, 205); c.lineTo(465, 208); c.closePath(); c.fill();
    circ(c, 460, 200, 1.8, '#16202c');
    c.beginPath(); c.moveTo(434, 208); c.lineTo(420, 198); c.lineTo(436, 218); c.closePath();
    c.fillStyle = '#35709e'; c.fill();
  } else plant(c, 446, 228, 0.55, '#8c4a2d');
  /* big wall clock — hands jump in the twin */
  clockFace(c, 104, 112, 60, M.has('a-clock') ? 5.6 : 3.35, M.has('a-clock') ? 0.5 : 5.25);
  circ(c, 104, 196, 13, '#c9962e'); line(c, 104, 172, 104, 184, '#7a5a14', 4);  // pendulum bob
  /* hanging gears along the top */
  gear(c, 212, 66, 26, 9, '#8a6a34', t * 0.12);
  gear(c, 262, 44, 17, 8, '#6e5326', -t * 0.18);
  if (M.has('a-gear')) gear(c, 316, 82, 24, 10, '#2f8f86', -t * 0.1);   // colour+lightness
  else gear(c, 316, 82, 24, 10, '#c9962e', -t * 0.1);
  gear(c, 362, 48, 14, 8, '#7a5c28', t * 0.2);
  /* brass key on a hook */
  if (!M.has('a-key')) {
    line(c, 232, 190, 232, 208, '#3d2712', 3);
    c.beginPath(); c.arc(232, 220, 11, 0, 6.2832); c.strokeStyle = '#d9a441'; c.lineWidth = 5; c.stroke();
    line(c, 232, 231, 232, 258, '#d9a441', 6);
    line(c, 232, 248, 244, 248, '#d9a441', 5); line(c, 232, 258, 242, 258, '#d9a441', 5);
  }
  /* shelf with books + bottles, left */
  c.fillStyle = '#4c3018'; rr(c, 22, 330, 196, 11, 3); c.fill();
  bookRow(c, 58, 330, 3, 2, 56);
  if (M.has('a-book')) { c.fillStyle = '#274b8f'; rr(c, 34, 268, 17, 62, 2); c.fill(); }
  else { c.fillStyle = '#b8432f'; rr(c, 34, 268, 17, 62, 2); c.fill(); }
  c.fillStyle = 'rgba(255,240,200,.6)'; c.fillRect(37, 276, 11, 3);
  bookRow(c, 118, 330, 2, 21, 48);
  bottle(c, 168, 330, 44, '#2f6f5e');
  if (!M.has('a-cork')) { c.fillStyle = '#c9a061'; rr(c, 163, 272, 10, 12, 2); c.fill(); }
  bottle(c, 196, 330, 34, '#7a4a8c');
  /* framed gear blueprint on the wall */
  c.fillStyle = '#3d2712'; rr(c, 286, 128, 96, 76, 5); c.fill();
  c.fillStyle = '#274b6e'; rr(c, 292, 134, 84, 64, 3); c.fill();
  gear(c, 322, 166, 19, 9, 'rgba(190,220,245,.85)', 0.3);
  gear(c, 352, 152, 11, 8, 'rgba(190,220,245,.6)', -0.2);
  c.strokeStyle = 'rgba(190,220,245,.55)'; c.lineWidth = 1.6;
  c.beginPath(); c.arc(322, 166, 27, 0, 6.2832); c.stroke();
  line(c, 300, 190, 368, 190, 'rgba(190,220,245,.5)', 2);
  /* second shelf, tools + jars */
  c.fillStyle = '#4c3018'; rr(c, 238, 238, 138, 10, 3); c.fill();
  bottle(c, 262, 238, 38, '#a63d2f'); bottle(c, 292, 238, 30, '#2f6f6a');
  gear(c, 330, 216, 17, 8, '#a67c2e', t * 0.15);
  c.fillStyle = '#d9c9a3'; rr(c, 350, 206, 20, 32, 3); c.fill();
  circ(c, 360, 222, 7, '#8c2f4a');
  /* workbench */
  c.fillStyle = '#5f3d20'; rr(c, 196, 368, 252, 16, 4); c.fill();
  c.fillStyle = '#4c3018'; c.fillRect(212, 384, 16, 62); c.fillRect(416, 384, 16, 62);
  c.fillStyle = '#6e4a28'; rr(c, 240, 392, 160, 34, 4); c.fill();
  circ(c, 320, 409, 6, '#d9a441');
  /* teapot on the bench — spout flips in the twin */
  const flip = M.has('a-teapot') ? -1 : 1;
  c.save(); c.translate(272, 368); c.scale(flip, 1);
  ell(c, 0, -20, 30, 21, '#2f7a72');
  c.beginPath(); c.moveTo(24, -30); c.quadraticCurveTo(48, -38, 50, -20);
  c.quadraticCurveTo(38, -14, 26, -12); c.closePath(); c.fillStyle = '#2f7a72'; c.fill();
  c.beginPath(); c.arc(-30, -22, 13, 1.2, 4.6); c.strokeStyle = '#25665e'; c.lineWidth = 6; c.stroke();
  circ(c, 0, -42, 7, '#d9a441'); ell(c, -8, -28, 9, 6, 'rgba(255,255,255,.35)');
  c.restore();
  /* open ledger + spectacles */
  c.fillStyle = '#f3e6c8'; rr(c, 330, 344, 74, 24, 3); c.fill();
  for (let i = 0; i < 3; i++) line(c, 338, 351 + i * 6, 396, 351 + i * 6, '#b09a6a', 2);
  c.beginPath(); c.arc(352, 336, 9, 0, 6.2832); c.arc(376, 336, 9, 0, 6.2832);
  c.strokeStyle = '#8a6a34'; c.lineWidth = 2.5; c.stroke();
  /* lamp, right — shade gains stripes */
  line(c, 512, 448, 512, 356, '#3d2712', 6);
  ell(c, 512, 452, 26, 7, '#3d2712');
  lampShade(c, 512, 356, '#d97b3f', M.has('a-lamp'));
  /* floor plant — grows in the twin */
  plant(c, 74, 462, M.has('a-plant') ? 1.35 : 0.95, '#7a4a2d');
  /* rug + sleeping cat */
  ell(c, 292, 460, 168, 34, '#8c3b34'); ell(c, 292, 460, 140, 26, '#a34a3e');
  c.fillStyle = '#e8c98a';
  for (let i = -3; i <= 3; i++) {
    if (M.has('a-rug') && i === -1) continue;                 // one diamond missing
    const dx = 292 + i * 38;
    c.beginPath(); c.moveTo(dx, 448); c.lineTo(dx + 11, 460); c.lineTo(dx, 472); c.lineTo(dx - 11, 460);
    c.closePath(); c.fill();
  }
  if (!M.has('a-cat')) cat(c, 404, 452, '#e08a3c');
  /* string of warm bulbs */
  c.beginPath(); c.moveTo(0, 18); c.quadraticCurveTo(290, 58, 580, 14);
  c.strokeStyle = 'rgba(30,18,8,.7)'; c.lineWidth = 2; c.stroke();
  for (let i = 0; i < 11; i++) {
    const bx = 26 + i * 53, by = 26 + Math.sin(i / 10 * Math.PI) * 17;
    circ(c, bx, by + 7, 5, i % 2 ? '#ffd98a' : '#ffb46a');
    circ(c, bx, by + 7, 11, 'rgba(255,190,100,.16)');
  }
}

/* ================= 2 · THE OBSERVATORY DOME ================= */
function paintObservatory(c, M, t) {
  grad(c, 0, 0, 580, 500, [[0, '#101c3d'], [0.6, '#1b2c55'], [1, '#141f3d']]);
  /* dome ribs */
  c.strokeStyle = 'rgba(140,170,230,.16)'; c.lineWidth = 10;
  for (let i = -2; i <= 2; i++) {
    c.beginPath(); c.arc(290, 560, 470 + i * 4, Math.PI * (1.18 + i * 0.16), Math.PI * (1.34 + i * 0.16)); c.stroke();
  }
  /* stars everywhere, identical in both twins */
  for (let i = 0; i < 110; i++) {
    const sx = hash01(i * 19 + 7) * 580, sy = hash01(i * 37 + 11) * 330;
    c.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.1 + i * 1.7));
    circ(c, sx, sy, hash01(i * 3) > 0.85 ? 2.2 : 1.3, '#eaf0ff');
  }
  c.globalAlpha = 1;
  /* comet — gone in the twin */
  if (!M.has('o-comet')) {
    const g = c.createLinearGradient(96, 62, 168, 104);
    g.addColorStop(0, 'rgba(160,220,255,0)'); g.addColorStop(1, 'rgba(200,240,255,.95)');
    c.strokeStyle = g; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(96, 60); c.lineTo(166, 102); c.stroke();
    circ(c, 170, 104, 8, '#eaf7ff'); circ(c, 170, 104, 15, 'rgba(170,225,255,.3)');
  }
  /* constellation — one extra star joins it */
  const cons = [[252, 66], [286, 92], [322, 74], [352, 106], [386, 88]];
  c.strokeStyle = 'rgba(190,215,255,.55)'; c.lineWidth = 1.6;
  c.beginPath(); cons.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  cons.forEach(([x, y]) => star4(c, x, y, 7, '#ffeeb0'));
  if (M.has('o-constellation')) star4(c, 318, 128, 9, '#ffeeb0');
  /* ringed planet — recolours (and lightens) in the twin */
  const pc = M.has('o-planet') ? '#57c8a8' : '#e08a5a';
  circ(c, 486, 96, 34, pc);
  ell(c, 474, 84, 13, 8, 'rgba(255,255,255,.35)');
  c.save(); c.translate(486, 96); c.rotate(-0.32);
  c.beginPath(); c.ellipse(0, 0, 58, 14, 0, 0, 6.2832);
  c.strokeStyle = M.has('o-planet') ? '#bfe8d8' : '#f2cf9a'; c.lineWidth = 7; c.stroke();
  c.restore();
  /* crescent moon, left — flips in the twin */
  circ(c, 74, 196, 27, '#f2e3b0');
  circ(c, M.has('o-moon') ? 88 : 60, 188, 23, '#182a52');
  /* astrolabe rings on a stand — inner ring vanishes */
  line(c, 392, 262, 392, 218, '#8a6a34', 5); ell(c, 392, 266, 24, 6, '#6e5326');
  c.beginPath(); c.arc(392, 186, 32, 0, 6.2832); c.strokeStyle = '#d9a441'; c.lineWidth = 5; c.stroke();
  if (!M.has('o-astrolabe')) {
    c.beginPath(); c.ellipse(392, 186, 32, 12, 0.6, 0, 6.2832);
    c.strokeStyle = '#b98a2e'; c.lineWidth = 3.5; c.stroke();
  }
  circ(c, 392, 186, 6, '#e8b34b');
  /* star chart board — plotted lines change pattern */
  c.fillStyle = '#23386b'; rr(c, 452, 196, 104, 128, 6); c.fill();
  c.strokeStyle = '#8a6a34'; c.lineWidth = 5; rr(c, 452, 196, 104, 128, 6); c.stroke();
  c.strokeStyle = 'rgba(190,215,255,.7)'; c.lineWidth = 2;
  const chart = M.has('o-chart')
    ? [[468, 300], [492, 262], [516, 288], [540, 232]]
    : [[468, 232], [492, 268], [516, 246], [540, 296]];
  c.beginPath(); chart.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  chart.forEach(([x, y]) => star4(c, x, y, 6, '#ffeeb0'));
  circ(c, 504, 216, 9, '#f2e3b0');
  /* floor */
  grad(c, 0, 392, 580, 108, [[0, '#1d2c52'], [1, '#121e3c']]);
  for (let i = 0; i < 6; i++) line(c, 0, 408 + i * 17, 580, 408 + i * 17, 'rgba(120,160,230,.14)', 2);
  ell(c, 290, 462, 190, 32, '#27396e'); ell(c, 290, 462, 158, 24, '#2f447e');
  if (!M.has('o-rug')) star4(c, 196, 462, 12, '#e8c98a');      // rug star missing
  star4(c, 290, 462, 10, '#e8c98a'); star4(c, 384, 462, 12, '#e8c98a');
  /* great telescope — points the other way in the twin */
  const dir = M.has('o-telescope') ? -1 : 1;
  c.save(); c.translate(196, 330); c.scale(dir, 1);
  line(c, 0, 0, -34, 96, '#5a4632', 9); line(c, 0, 0, 36, 96, '#5a4632', 9); line(c, 0, 0, 2, 100, '#4a3826', 8);
  c.save(); c.rotate(-0.62);
  const tg = c.createLinearGradient(0, -20, 0, 20);
  tg.addColorStop(0, '#d9a441'); tg.addColorStop(0.5, '#a67c2e'); tg.addColorStop(1, '#7a5c28');
  c.fillStyle = tg; rr(c, -58, -19, 168, 38, 16); c.fill();
  c.fillStyle = '#5a3a1e'; rr(c, 96, -23, 20, 46, 8); c.fill();
  circ(c, 106, 0, 13, '#9fd4e8');
  c.fillStyle = '#8a6a34'; rr(c, -76, -8, 20, 16, 5); c.fill();
  c.restore(); circ(c, 0, 0, 13, '#6e5326');
  c.restore();
  /* globe — grows in the twin */
  const gr = M.has('o-globe') ? 40 : 30;
  line(c, 84, 448, 84, 408, '#6e5326', 7); ell(c, 84, 452, 30, 7, '#4a3826');
  circ(c, 84, 408 - gr + 12, gr, '#3a6ea8');
  ell(c, 70, 396 - gr + 12, gr * 0.42, gr * 0.26, '#57a86a');
  ell(c, 100, 416 - gr + 12, gr * 0.34, gr * 0.22, '#57a86a');
  c.beginPath(); c.arc(84, 408 - gr + 12, gr + 5, 0.4, 2.4);
  c.strokeStyle = '#d9a441'; c.lineWidth = 4; c.stroke();
  /* scroll shelf + crate of star atlases, left wall */
  c.fillStyle = '#2c2114'; rr(c, 26, 322, 116, 10, 3); c.fill();
  for (let i = 0; i < 4; i++) {
    const sx = 44 + i * 26;
    c.fillStyle = '#e8dcc0'; rr(c, sx - 8, 282, 16, 40, 7); c.fill();
    ell(c, sx, 282, 8, 4, '#c9b489');
    c.fillStyle = '#8c3b4a'; c.fillRect(sx - 8, 298, 16, 5);
  }
  /* desk with books + oil lamp (lamp missing in the twin) */
  c.fillStyle = '#3a2c1c'; rr(c, 330, 392, 150, 14, 4); c.fill();
  c.fillRect(344, 406, 13, 48); c.fillRect(452, 406, 13, 48);
  bookRow(c, 342, 392, 4, 9, 46);
  if (!M.has('o-lamp')) {
    ell(c, 440, 386, 17, 8, '#8a6a34');
    c.beginPath(); c.moveTo(428, 386); c.quadraticCurveTo(440, 348, 452, 386); c.closePath();
    c.fillStyle = 'rgba(255,214,140,.85)'; c.fill();
    circ(c, 440, 372, 26, 'rgba(255,205,110,.22)');
  }
  /* armchair — reupholstered in the twin */
  const chair = M.has('o-chair') ? '#2f8f86' : '#8c3b4a';
  c.fillStyle = chair; rr(c, 500, 372, 58, 66, 14); c.fill();
  rr(c, 492, 408, 20, 34, 9); c.fill(); rr(c, 546, 408, 20, 34, 9); c.fill();
  c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, 510, 382, 38, 34, 10); c.fill();
  /* stack of atlases — one extra in the twin */
  const stack = M.has('o-books') ? 4 : 3, cols = ['#a63d2f', '#2f6f6a', '#d9a441', '#4a5d9e'];
  for (let i = 0; i < stack; i++) {
    c.fillStyle = cols[i]; rr(c, 238 + (i % 2) * 5, 448 - i * 17, 64, 16, 3); c.fill();
    c.fillStyle = 'rgba(255,240,200,.5)'; c.fillRect(244 + (i % 2) * 5, 452 - i * 17, 30, 3);
  }
  /* hanging lantern string */
  c.beginPath(); c.moveTo(0, 330); c.quadraticCurveTo(290, 372, 580, 326);
  c.strokeStyle = 'rgba(160,190,240,.35)'; c.lineWidth = 2; c.stroke();
  for (let i = 0; i < 7; i++) {
    const lx = 48 + i * 82, ly = 340 + Math.sin(i / 6 * Math.PI) * 15;
    if (i === 3) continue;                                     // keep telescope clear
    ell(c, lx, ly + 12, 9, 12, i % 2 ? '#ffd98a' : '#9fd4e8');
    circ(c, lx, ly + 12, 19, 'rgba(255,220,150,.13)');
  }
}

/* ================= 3 · THE PUPPET THEATRE ================= */
function puppet(c, x, y, coat, hat, mask) {
  line(c, x - 34, y - 108, x - 52, y - 196, 'rgba(60,40,20,.65)', 1.6);
  line(c, x + 34, y - 108, x + 52, y - 196, 'rgba(60,40,20,.65)', 1.6);
  line(c, x, y - 128, x, y - 196, 'rgba(60,40,20,.65)', 1.6);
  c.fillStyle = coat;                                          // coat
  c.beginPath(); c.moveTo(x - 26, y); c.quadraticCurveTo(x - 30, y - 78, x - 15, y - 92);
  c.lineTo(x + 15, y - 92); c.quadraticCurveTo(x + 30, y - 78, x + 26, y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,240,200,.85)';
  circ(c, x, y - 74, 4, '#f7ead2'); circ(c, x, y - 56, 4, '#f7ead2'); circ(c, x, y - 38, 4, '#f7ead2');
  line(c, x - 16, y - 84, x - 44, y - 44, coat, 13);           // arms
  line(c, x + 16, y - 84, x + 44, y - 44, coat, 13);
  circ(c, x - 46, y - 40, 8, '#f2c894'); circ(c, x + 46, y - 40, 8, '#f2c894');
  circ(c, x, y - 112, 21, '#f2c894');                          // head
  circ(c, x - 7, y - 116, 2.6, '#33200e'); circ(c, x + 7, y - 116, 2.6, '#33200e');
  c.beginPath(); c.arc(x, y - 106, 8, 0.25, Math.PI - 0.25);
  c.strokeStyle = '#a63d2f'; c.lineWidth = 2.5; c.stroke();
  circ(c, x - 13, y - 107, 4.5, 'rgba(240,120,110,.65)');
  circ(c, x + 13, y - 107, 4.5, 'rgba(240,120,110,.65)');
  if (mask) {                                                  // domino mask
    c.fillStyle = mask; rr(c, x - 17, y - 124, 34, 13, 6); c.fill();
    circ(c, x - 7, y - 117, 3, '#f2c894'); circ(c, x + 7, y - 117, 3, '#f2c894');
  }
  if (hat) {
    c.fillStyle = hat; rr(c, x - 15, y - 156, 30, 28, 4); c.fill();
    ell(c, x, y - 128, 26, 6, hat);
    c.fillStyle = '#e8b34b'; c.fillRect(x - 15, y - 136, 30, 6);
  }
}
function paintTheatre(c, M, t) {
  grad(c, 0, 0, 580, 500, [[0, '#3d1f33'], [0.7, '#54263f'], [1, '#3a1c2e']]);
  /* painted backdrop: hills, sun, cottage */
  c.save(); rr(c, 92, 86, 396, 300, 10); c.clip();
  grad(c, 92, 86, 396, 300, [[0, '#8ec9e8'], [0.55, '#cdeac8'], [1, '#7ab86a']]);
  circ(c, 428, 132, 26, '#ffd94d'); circ(c, 428, 132, 38, 'rgba(255,217,77,.3)');
  ell(c, 170, 150, 42, 15, 'rgba(255,255,255,.9)'); ell(c, 300, 122, 34, 12, 'rgba(255,255,255,.85)');
  ell(c, 150, 392, 190, 90, '#5da354'); ell(c, 450, 398, 200, 96, '#4c9448');
  c.fillStyle = '#f3e6c8'; rr(c, 246, 262, 86, 66, 4); c.fill();       // cottage
  c.fillStyle = '#a63d2f';
  c.beginPath(); c.moveTo(236, 264); c.lineTo(289, 222); c.lineTo(342, 264); c.closePath(); c.fill();
  c.fillStyle = '#6e4a28'; rr(c, 278, 292, 22, 36, 3); c.fill();
  c.fillStyle = '#9fd4e8'; rr(c, 256, 278, 16, 16, 2); c.fill(); rr(c, 306, 278, 16, 16, 2); c.fill();
  for (let i = 0; i < 16; i++) {                                       // backdrop flowers
    const fx = 110 + hash01(i * 23 + 4) * 360, fy = 336 + hash01(i * 41 + 9) * 42;
    circ(c, fx, fy, 4, ['#e86a8a', '#ffd94d', '#ffffff'][i % 3]);
  }
  c.restore();
  c.strokeStyle = '#8a6a34'; c.lineWidth = 6; rr(c, 92, 86, 396, 300, 10); c.stroke();
  /* stage floor boards */
  grad(c, 0, 386, 580, 114, [[0, '#7a5230'], [1, '#54371c']]);
  for (let i = 0; i < 6; i++) line(c, 0, 402 + i * 18, 580, 402 + i * 18, 'rgba(0,0,0,.3)', 2);
  ell(c, 290, 446, 210, 30, 'rgba(255,220,150,.14)');                  // spotlight pool
  /* side curtains with folds; right curtain gains gold dots */
  for (const side of [0, 1]) {
    const x0 = side ? 488 : 0;
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i % 2 ? '#8c2440' : '#a62e4e';
      c.beginPath();
      c.moveTo(x0 + i * 19, 0); c.quadraticCurveTo(x0 + i * 19 + (side ? -14 : 14), 210, x0 + i * 19 + (side ? -26 : 26), 420);
      c.lineTo(x0 + i * 19 + 20, 420); c.quadraticCurveTo(x0 + i * 19 + 20, 200, x0 + i * 19 + 20, 0);
      c.closePath(); c.fill();
    }
    if (side && M.has('p-curtain')) {
      c.fillStyle = '#e8c98a';
      for (let i = 0; i < 12; i++) circ(c, 502 + hash01(i * 13) * 66, 60 + i * 30, 4.5, '#e8c98a');
    }
    c.fillStyle = '#d9a441'; c.fillRect(x0, 408, 92, 9);               // gold fringe bar
  }
  /* valance + marquee bulbs; one bulb dark in the twin */
  c.fillStyle = '#8c2440'; rr(c, 0, 0, 580, 52, 0); c.fill();
  for (let i = 0; i < 10; i++) {
    c.beginPath(); c.arc(29 + i * 58, 52, 29, 0, Math.PI); c.fillStyle = '#8c2440'; c.fill();
  }
  for (let i = 0; i < 12; i++) {
    const bx = 26 + i * 48, dark = M.has('p-bulb') && i === 6;
    circ(c, bx, 26, 7, dark ? '#5a4632' : (i % 2 ? '#ffd98a' : '#ffb46a'));
    if (!dark) circ(c, bx, 26, 15, 'rgba(255,200,110,.18)');
  }
  /* bunting under the valance — a flag changes colour */
  c.beginPath(); c.moveTo(96, 66); c.quadraticCurveTo(290, 104, 484, 66);
  c.strokeStyle = 'rgba(40,24,10,.8)'; c.lineWidth = 2; c.stroke();
  const flagCols = ['#e86a4e', '#e8b34b', '#2f8f86', '#4a6ec4', '#a64a8c'];
  for (let i = 0; i < 9; i++) {
    const fx = 122 + i * 42, fy = 76 + Math.sin(i / 8 * Math.PI) * 14;
    c.fillStyle = (M.has('p-bunting') && i === 2) ? '#274b8f' : flagCols[i % 5];
    c.beginPath(); c.moveTo(fx - 13, fy); c.lineTo(fx + 13, fy); c.lineTo(fx, fy + 26); c.closePath(); c.fill();
  }
  /* spotlights from the wings — left beam recolours */
  const beam = M.has('p-spot') ? 'rgba(140,230,200,.30)' : 'rgba(255,220,140,.30)';
  c.beginPath(); c.moveTo(66, 96); c.lineTo(238, 446); c.lineTo(340, 446); c.closePath();
  c.fillStyle = beam; c.fill();
  c.beginPath(); c.moveTo(514, 96); c.lineTo(342, 446); c.lineTo(244, 446); c.closePath();
  c.fillStyle = 'rgba(255,220,140,.22)'; c.fill();
  circ(c, 66, 96, 15, '#3a2c1c'); circ(c, 66, 96, 9, M.has('p-spot') ? '#8ee6c8' : '#ffd98a');
  circ(c, 514, 96, 15, '#3a2c1c'); circ(c, 514, 96, 9, '#ffd98a');
  /* the two stars of the show */
  puppet(c, 150, 404, '#2f6f8f', M.has('p-hat') ? null : '#33244a', null);
  puppet(c, 430, 404, '#a63d2f', '#7a2d4a', M.has('p-mask') ? '#1f7a5e' : '#274b8f');
  /* drum between them — grows in the twin */
  const dr = M.has('p-drum') ? 1.32 : 1;
  c.save(); c.translate(290, 438); c.scale(dr, dr);
  c.fillStyle = '#c4453a'; rr(c, -34, -30, 68, 42, 6); c.fill();
  ell(c, 0, -30, 34, 10, '#f3e6c8');
  c.strokeStyle = '#f3e6c8'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-34, -16); c.lineTo(-17, 8); c.lineTo(0, -16); c.lineTo(17, 8); c.lineTo(34, -16); c.stroke();
  line(c, -26, -58, -8, -34, '#c9a061', 5); line(c, 30, -56, 12, -34, '#c9a061', 5);
  circ(c, -28, -60, 6, '#e8b34b'); circ(c, 32, -58, 6, '#e8b34b');
  c.restore();
  /* balloon — extra in the twin */
  if (M.has('p-balloon')) {
    ell(c, 512, 196, 24, 30, '#e86a4e');
    ell(c, 503, 184, 8, 12, 'rgba(255,255,255,.4)');
    c.beginPath(); c.moveTo(512, 226); c.quadraticCurveTo(500, 252, 514, 276);
    c.strokeStyle = 'rgba(50,30,16,.8)'; c.lineWidth = 2; c.stroke();
  }
  /* toy train along the footlights — extra carriage */
  const cars = M.has('p-train') ? 3 : 2, carCols = ['#2f8f86', '#e8b34b', '#a64a8c'];
  for (let i = 0; i < cars; i++) {
    const tx = 96 + i * 58;
    c.fillStyle = carCols[i]; rr(c, tx, 452, 50, 24, 5); c.fill();
    circ(c, tx + 12, 480, 8, '#33200e'); circ(c, tx + 38, 480, 8, '#33200e');
    circ(c, tx + 25, 446, 9, '#f2c894');
  }
  /* vase of flowers, right — a bloom goes missing */
  c.fillStyle = '#4a6ec4';
  c.beginPath(); c.moveTo(472, 470); c.quadraticCurveTo(458, 434, 470, 424);
  c.lineTo(494, 424); c.quadraticCurveTo(506, 434, 492, 470); c.closePath(); c.fill();
  const blooms = [[466, 402, '#e86a8a'], [482, 390, '#ffd94d'], [498, 402, '#a64a8c']];
  blooms.forEach(([bx, by, col], i) => {
    if (M.has('p-flower') && i === 1) return;
    line(c, 482, 426, bx, by + 6, '#2e6b34', 3);
    for (let p = 0; p < 5; p++) {
      const a = p / 5 * 6.2832;
      circ(c, bx + Math.cos(a) * 8, by + Math.sin(a) * 8, 6.5, col);
    }
    circ(c, bx, by, 5, '#fff3c8');
  });
  /* prop clock on the backdrop shelf — hands move */
  clockFace(c, 150, 196, 30, M.has('p-clock') ? 1.1 : 4.4, M.has('p-clock') ? 3.6 : 0.9);
  /* footlights */
  for (let i = 0; i < 9; i++) {
    const fx = 60 + i * 58;
    circ(c, fx, 494, 6, i % 2 ? '#ffd98a' : '#ffb46a');
    circ(c, fx, 494, 13, 'rgba(255,200,110,.15)');
  }
}

/* ---------- registry: declared differences, kind + player-facing label ---------- */
const SCENES = [
  {
    id: 'atelier', name: "The Clockmaker's Atelier", sub: 'gears, ledgers & one sleeping cat',
    paint: paintAtelier,
    diffs: [
      { id: 'a-clock', x: 104, y: 112, kind: 'detail', label: 'the wall clock tells a different time' },
      { id: 'a-gear', x: 316, y: 82, kind: 'colour', label: 'a hanging gear changed colour' },
      { id: 'a-star', x: 438, y: 118, kind: 'extra', label: 'a bright star appeared in the window' },
      { id: 'a-bird', x: 446, y: 210, kind: 'extra', label: 'a bird landed on the sill' },
      { id: 'a-key', x: 232, y: 228, kind: 'missing', label: 'the brass key is gone from its hook' },
      { id: 'a-book', x: 42, y: 298, kind: 'colour', label: 'a book on the shelf changed colour' },
      { id: 'a-cork', x: 168, y: 282, kind: 'detail', label: 'a bottle lost its cork' },
      { id: 'a-teapot', x: 272, y: 342, kind: 'mirror', label: 'the teapot turned around' },
      { id: 'a-lamp', x: 512, y: 338, kind: 'pattern', label: 'the lampshade gained stripes' },
      { id: 'a-plant', x: 74, y: 430, kind: 'size', label: 'the floor plant grew' },
      { id: 'a-rug', x: 254, y: 460, kind: 'pattern', label: 'a diamond is missing from the rug' },
      { id: 'a-cat', x: 404, y: 452, kind: 'missing', label: 'the cat wandered off' },
    ],
  },
  {
    id: 'observatory', name: 'The Observatory Dome', sub: 'comets, charts & a very patient telescope',
    paint: paintObservatory,
    diffs: [
      { id: 'o-comet', x: 140, y: 86, kind: 'missing', label: 'the comet has flown away' },
      { id: 'o-constellation', x: 318, y: 100, kind: 'extra', label: 'a star joined the constellation' },
      { id: 'o-planet', x: 486, y: 96, kind: 'colour', label: 'the ringed planet changed colour' },
      { id: 'o-moon', x: 74, y: 196, kind: 'mirror', label: 'the crescent moon flipped' },
      { id: 'o-astrolabe', x: 392, y: 186, kind: 'detail', label: 'the astrolabe lost its inner ring' },
      { id: 'o-chart', x: 504, y: 262, kind: 'pattern', label: 'the star chart was redrawn' },
      { id: 'o-telescope', x: 196, y: 316, kind: 'mirror', label: 'the telescope swung around' },
      { id: 'o-lamp', x: 440, y: 368, kind: 'missing', label: 'the oil lamp went out' },
      { id: 'o-globe', x: 84, y: 392, kind: 'size', label: 'the globe grew' },
      { id: 'o-books', x: 270, y: 428, kind: 'extra', label: 'an atlas joined the stack' },
      { id: 'o-rug', x: 196, y: 462, kind: 'pattern', label: 'a star is missing from the rug' },
      { id: 'o-chair', x: 529, y: 406, kind: 'colour', label: 'the armchair was reupholstered' },
    ],
  },
  {
    id: 'theatre', name: 'The Puppet Theatre', sub: 'two stars, one drum, no stage fright',
    paint: paintTheatre,
    diffs: [
      { id: 'p-bulb', x: 314, y: 26, kind: 'detail', label: 'a marquee bulb went dark' },
      { id: 'p-bunting', x: 206, y: 92, kind: 'colour', label: 'a bunting flag changed colour' },
      { id: 'p-spot', x: 66, y: 96, kind: 'colour', label: 'the left spotlight changed colour' },
      { id: 'p-balloon', x: 512, y: 196, kind: 'extra', label: 'a balloon floated in' },
      { id: 'p-clock', x: 150, y: 196, kind: 'detail', label: 'the prop clock tells a different time' },
      { id: 'p-hat', x: 150, y: 276, kind: 'missing', label: 'a puppet lost its top hat' },
      { id: 'p-mask', x: 430, y: 288, kind: 'colour', label: 'a domino mask changed colour' },
      { id: 'p-curtain', x: 532, y: 330, kind: 'pattern', label: 'gold dots appeared on the curtain' },
      { id: 'p-drum', x: 290, y: 420, kind: 'size', label: 'the drum grew' },
      { id: 'p-train', x: 212, y: 464, kind: 'extra', label: 'the toy train gained a carriage' },
      { id: 'p-flower', x: 482, y: 404, kind: 'missing', label: 'a flower left the vase' },
    ],
  },
];
