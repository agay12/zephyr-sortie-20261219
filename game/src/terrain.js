// Terrain: a deterministic heightfield from layered noise. Recognisable from
// the air — a coastal strip (water, then grass plain carrying the runway),
// rolling hills, then a snow-capped ridge on the horizon.

import { makeNoise, clamp, lerp } from './math.js';
import { COLORS } from './config.js';

export function makeTerrain(seed) {
  const base = makeNoise(seed);
  const ridge = makeNoise(seed + 999);

  // Height at (x, z). The runway corridor along x∈[-60,60], z<2200 is flat.
  function height(x, z) {
    if (z > -40 && z < 900 && Math.abs(x) < 90) return 0; // airfield flats
    let h = 0;
    h += base(x * 0.004, z * 0.004) * 260;
    h += base(x * 0.015, z * 0.015) * 46;
    h += ridge(x * 0.0021, z * 0.0021) * 260;
    // Flatten toward the runway strip so approaches read clearly.
    const flat = Math.max(0, 1 - Math.abs(x) / 220);
    return lerp(h, h * 0.15, Math.min(1, Math.max(0, 1 - Math.abs(x) / 160)));
  }

  // What colour a ground cell takes, by height and slope. Green plains near
  // the field, forested hills, then rock and the snow line on the ridge.
  function colorAt(h, slope) {
    if (h < 55) return slope > 0.75 ? COLORS.rock : COLORS.grass1;
    if (h < 180) return slope > 0.75 ? COLORS.rock : COLORS.grass2;
    if (h < 300) return slope > 0.7 ? COLORS.rock : COLORS.grass2;
    return h > 380 ? COLORS.snow : COLORS.rock;
  }

  return { height, colorAt, seed };
}

export const SEED_DEFAULT = 20261219;
export const terrain = makeTerrain(20261219);

// The home runway: a strip along +z starting at z=0, x centered.
export const RUNWAY = {
  x0: -22, x1: 22,
  z0: 0, z1: 620,
  elevation: 0,
};
