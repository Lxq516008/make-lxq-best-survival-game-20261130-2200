// A small seeded random source (mulberry32) and a value-noise field, so the island and every
// scripted screenshot come out the same for the same seed.

export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => Math.floor(lo + (hi - lo + 1) * next()),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
  };
}

function hash2(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t) => t * t * (3 - 2 * t);

/** Smooth value noise in [0,1] with a few octaves; `scale` is the feature size in pixels. */
export function noise2(x, y, seed, scale = 300, octaves = 3) {
  let total = 0;
  let amp = 1;
  let norm = 0;
  let s = scale;
  for (let o = 0; o < octaves; o++) {
    const gx = x / s;
    const gy = y / s;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = smooth(gx - x0);
    const fy = smooth(gy - y0);
    const k = seed + o * 101;
    const a = hash2(x0, y0, k);
    const b = hash2(x0 + 1, y0, k);
    const c = hash2(x0, y0 + 1, k);
    const d = hash2(x0 + 1, y0 + 1, k);
    total += amp * ((a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy);
    norm += amp;
    amp *= 0.5;
    s *= 0.5;
  }
  return total / norm;
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
