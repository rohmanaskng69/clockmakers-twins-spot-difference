'use strict';
/* Synthesised WebAudio: a music-box pluck for finds (pitch climbs with the
   combo), a soft wooden thud for misses, a little chime arpeggio to close a
   level. No assets, created lazily on the first user gesture. */
const AudioBox = (() => {
  let ctx = null, muted = false;
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.7, 1318.5, 1568.0, 1760.0];
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, t0, dur, gain, type) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'triangle'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    found(combo) {
      if (!ensure()) return;
      const f = SCALE[Math.min(combo, SCALE.length - 1)], t = ctx.currentTime;
      tone(f, t, 0.55, 0.16); tone(f * 2, t, 0.3, 0.05, 'sine'); tone(f * 3, t + 0.02, 0.18, 0.02, 'sine');
    },
    wrong() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      tone(140, t, 0.16, 0.14, 'sine'); tone(96, t, 0.2, 0.1, 'sine');
    },
    hint() { if (ensure()) tone(880, ctx.currentTime, 0.25, 0.06, 'sine'); },
    complete() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.11, 0.7, 0.13));
    },
  };
})();
