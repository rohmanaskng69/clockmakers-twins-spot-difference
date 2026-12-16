'use strict';
/* Screenshot staging (?shot=atelier|observatory|theatre|hard): real mid-hunt
   states of the shipped game — rings on found differences, several still
   hidden, the remaining counter above zero. Deterministic: fixed level,
   fixed finds, fixed clock, so the same frame renders everywhere. */
function stageShot(mode) {
  const plan = {
    atelier:     { level: 3,  find: 3, score: 1150, combo: 3, elapsed: 74,  loupe: true },
    observatory: { level: 7,  find: 3, score: 2480, combo: 4, elapsed: 112, hint: 2 },
    theatre:     { level: 8,  find: 4, score: 3310, combo: 4, elapsed: 96,  burst: true },
    hard:        { level: 11, find: 4, score: 5120, combo: 5, elapsed: 171, hint: 3 },
  }[mode];
  if (!plan) return false;
  startLevel(plan.level);
  G.score = plan.score; G.combo = plan.combo; G.bestCombo = plan.combo;
  G.elapsed = plan.elapsed; G.t = 40;
  /* spread the finds across the panel so the rings read at a glance */
  const sorted = G.diffs.slice().sort((a, b) => a.x - b.x);
  const step = Math.max(1, Math.floor(sorted.length / plan.find));
  for (let i = 0; i < plan.find; i++) {
    const d = sorted[Math.min(sorted.length - 1, i * step)];
    G.found.add(d.id);
    G.rings.push({ x: d.x, y: d.y, born: G.t - 0.18 - i * 0.05 });
  }
  if (plan.burst) {
    const d = G.diffs.find(v => G.found.has(v.id));
    if (d) burst(d.x, d.y, 1);
    for (const p of G.particles) { p.x += p.vx * 0.22; p.y += p.vy * 0.22; p.life = 0.85; }
  }
  if (plan.hint) {
    const left = G.diffs.filter(d => !G.found.has(d.id));
    G.hintTarget = left[left.length - 1].id;
    G.hintTier = plan.hint; G.hintUntil = G.t + 60;
  }
  if (plan.loupe) {
    /* park the loupe over the wall clock and hanging gears so the glass
       is full of readable detail — never over blank wall */
    G.loupe = true;
    G.mouse = { x: PANEL_X[0] + 122, y: PANEL_Y + 138, panel: 0 };
  }
  say(remaining() + ' differences still hiding…', 60);
  window.__shotReady = true;
  return true;
}
