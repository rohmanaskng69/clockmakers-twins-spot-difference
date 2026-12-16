'use strict';
/* Seeded RNG (mulberry32): decorative scatter and screenshot staging must
   reproduce exactly on every machine, so nothing here uses Math.random. */
function mulberry32(seed) {
  let a = seed | 0;
  return function () {
    a = a + 0x6d2b79f5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
/* Deterministic 0..1 hash for star/gear scatter keyed by an index. */
function hash01(n) {
  let x = Math.imul(n | 0, 2654435761);
  x ^= x >>> 13; x = Math.imul(x, 1274126177); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
