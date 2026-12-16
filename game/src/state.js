'use strict';
/* Game state + rules. A level revisits one of the three rooms; early visits
   favour pop-out changes (missing/extra/colour), later visits hide quieter
   ones (detail/mirror/pattern) — difficulty by kind, not just by count. */
const KIND_ORDER_EARLY = ['missing', 'extra', 'colour', 'size', 'pattern', 'mirror', 'detail'];
const KIND_ORDER_LATE = ['detail', 'mirror', 'pattern', 'size', 'colour', 'extra', 'missing'];

const G = {
  screen: 'title',            // title | play | complete | finale
  level: 0, scene: null, diffs: [], found: new Set(),
  score: 0, combo: 0, bestCombo: 0, mistakes: 0, hintsUsed: 0,
  elapsed: 0, lockUntil: 0, message: '', messageUntil: 0,
  hintTier: 0, hintTarget: null, hintUntil: 0,
  particles: [], wrongMarks: [], rings: [],
  cursor: { x: 290, y: 250, panel: 0, visible: false },
  mouse: { x: -99, y: -99, panel: -1 },
  loupe: false, flicker: false, shake: 0, t: 0,
  stars: {}, unlocked: 1, totalScore: 0,
};
try {
  const saved = JSON.parse(localStorage.getItem('clockmakers-twins') || '{}');
  G.stars = saved.stars || {}; G.unlocked = saved.unlocked || 1; G.totalScore = saved.totalScore || 0;
} catch (e) { /* private mode: play without persistence */ }
function saveProgress() {
  try {
    localStorage.setItem('clockmakers-twins', JSON.stringify(
      { stars: G.stars, unlocked: G.unlocked, totalScore: G.totalScore }));
  } catch (e) { /* ignore */ }
}

/* Pick this level's differences: kind-ordered for the visit number, rotated
   by level so revisits are not the same subset, spread across the panel. */
function levelDiffs(level) {
  const scene = SCENES[level % SCENES.length];
  const visit = Math.floor(level / SCENES.length);        // 0..3
  const order = visit < 2 ? KIND_ORDER_EARLY : KIND_ORDER_LATE;
  const pool = scene.diffs.slice().sort((a, b) =>
    order.indexOf(a.kind) - order.indexOf(b.kind));
  const rotated = pool.slice(level % pool.length).concat(pool.slice(0, level % pool.length));
  const want = LEVEL_DIFFS[level], picked = [];
  for (const d of rotated) {
    if (picked.length >= want) break;
    if (picked.every(p => Math.hypot(p.x - d.x, p.y - d.y) >= 80)) picked.push(d);
  }
  for (const d of rotated) {                              // top up if spacing starved us
    if (picked.length >= want) break;
    if (!picked.includes(d)) picked.push(d);
  }
  return { scene, diffs: picked };
}

function startLevel(level) {
  const { scene, diffs } = levelDiffs(level);
  G.level = level; G.scene = scene; G.diffs = diffs;
  G.found = new Set(); G.combo = 0; G.mistakes = 0; G.hintsUsed = 0;
  G.elapsed = 0; G.hintTier = 0; G.hintTarget = null;
  G.particles = []; G.wrongMarks = []; G.rings = [];
  G.screen = 'play';
  say(scene.name + ' — find ' + diffs.length + ' differences', 3.2);
}
function remaining() { return G.diffs.length - G.found.size; }
function say(msg, secs) { G.message = msg; G.messageUntil = G.t + (secs || 2.4); }

function burst(x, y, panel) {
  const cols = ['#2ee6a8', '#e8b34b', '#fff3c8', '#7ad4ff'];
  for (let i = 0; i < 26; i++) {
    const a = hash01(i * 7 + G.found.size * 131) * 6.2832;
    const sp = 60 + hash01(i * 13 + 5) * 170;
    G.particles.push({
      x: PANEL_X[panel] + x, y: PANEL_Y + y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
      life: 1, size: 2.5 + hash01(i * 3) * 3.5, col: cols[i % 4],
    });
  }
}

/* A click (or keyboard Enter) at panel-local x,y. Either twin counts. */
function poke(x, y, panel) {
  if (G.screen !== 'play' || G.t < G.lockUntil) return;
  const hit = G.diffs.find(d => !G.found.has(d.id) &&
    Math.hypot(d.x - x, d.y - y) <= HIT_R);
  if (hit) {
    G.found.add(hit.id);
    G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
    const gain = 100 + (G.combo - 1) * 25;
    G.score += gain;
    G.rings.push({ x: hit.x, y: hit.y, born: G.t });
    burst(hit.x, hit.y, panel);
    AudioBox.found(G.combo);
    if (G.hintTarget === hit.id) { G.hintTier = 0; G.hintTarget = null; }
    say('Found — ' + hit.label + '  +' + gain, 2.6);
    if (remaining() === 0) finishLevel();
  } else {
    G.combo = 0; G.mistakes++;
    G.score = Math.max(0, G.score - 40);
    G.lockUntil = G.t + 0.9;                              // brief lock stops click-spam
    G.shake = 5;
    G.wrongMarks.push({ x, y, panel, born: G.t });
    AudioBox.wrong();
    say('Nothing changed there…  −40', 1.6);
  }
}

function finishLevel() {
  const par = PAR_SECONDS[G.level];
  const timeBonus = Math.max(0, Math.round((par - G.elapsed) * 2));
  G.score += timeBonus;
  G.lastBonus = timeBonus;
  const stars = G.mistakes === 0 && G.hintsUsed <= 1 ? 3
    : G.mistakes <= 3 && G.hintsUsed <= 4 ? 2 : 1;
  G.lastStars = stars;
  G.stars[G.level] = Math.max(G.stars[G.level] || 0, stars);
  G.unlocked = Math.max(G.unlocked, Math.min(LEVELS, G.level + 2));
  G.totalScore += G.score;
  saveProgress();
  AudioBox.complete();
  G.screen = G.level === LEVELS - 1 ? 'finale' : 'complete';
}

/* Tiered hint: 1 = kind of change, 2 = quadrant, 3 = pulsing ring.
   Each tier costs score; the target is the longest-unfound difference. */
function useHint() {
  if (G.screen !== 'play' || remaining() === 0) return;
  if (!G.hintTarget || G.found.has(G.hintTarget)) {
    const left = G.diffs.filter(d => !G.found.has(d.id));
    G.hintTarget = left[0].id; G.hintTier = 0;
  }
  G.hintTier = Math.min(3, G.hintTier + 1);
  G.hintsUsed++;
  G.score = Math.max(0, G.score - [0, 30, 60, 120][G.hintTier]);
  G.hintUntil = G.t + 6;
  const d = G.diffs.find(v => v.id === G.hintTarget);
  if (G.hintTier === 1) say('Hint: look for a ' + d.kind + ' change', 4);
  else if (G.hintTier === 2) {
    const where = (d.y < PANEL_H / 2 ? 'top' : 'bottom') + '-' + (d.x < PANEL_W / 2 ? 'left' : 'right');
    say('Hint: it hides in the ' + where + ' quarter', 4);
  } else say('Hint: follow the pulsing ring', 4);
  AudioBox.hint();
}

function stepState(dt) {
  G.t += dt;
  if (G.screen === 'play') G.elapsed += dt;
  G.shake = G.shake * Math.pow(2, -dt / 0.06);            // half-life decay, fps-independent
  for (const p of G.particles) {
    p.vy += 330 * dt; p.vx *= Math.pow(2, -dt / 0.5);
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.15;
  }
  G.particles = G.particles.filter(p => p.life > 0);
  G.wrongMarks = G.wrongMarks.filter(m => G.t - m.born < 0.8);
  G.rings = G.rings.filter(r => G.t - r.born < 0.55);
}
