// Small vector helpers and a seeded RNG (mulberry32). The sortie is
// deterministic: the same seed builds the same terrain, rings and weather,
// so screenshots and runs reproduce.

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Smooth value noise on a lattice — the terrain's building block.
export function makeNoise(seed) {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const grid = [];
  for (let i = 0; i < 256; i++) grid[i] = rand();
  const at = (ix, iz) => grid[(ix & 7) * 32 + (iz & 7)];
  const smooth = (t) => t * t * (3 - 2 * t);
  return function noise(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const a = at(ix, iz), b = at(ix + 1, iz);
    const c = at(ix, iz + 1), d = at(ix + 1, iz + 1);
    const u = smooth(fx), v = smooth(fz);
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  };
}

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return function rng() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return (s >>> 0) / 4294967296;
  };
}
