import * as THREE from '../vendor/three.module.js';
import { makeRng, valueNoise, fbm, ridged } from './noise.js';

// Shared world constants used by terrain sampling and scenery placement.
export const WORLD = {
  size: 4096,          // world extent in world units (x/z)
  half: 2048,
  waterLevel: 50,
  maxHeight: 260,
  seed: 1337,
};

// Terrain height field. Deterministic from seed. Returns height in world units.
export function terrainHeight(x, z, seed = WORLD.seed) {
  const s = seed;
  // Base rolling terrain
  let h = fbm(x * 0.0016, z * 0.0016, s, 5) * 120;
  // Mountain ridges (ridged noise) masked by a large-scale mask
  const mMask = fbm(x * 0.0007 + 100, z * 0.0007 - 50, s + 999, 3);
  const ridge = ridged(x * 0.0022, z * 0.0022, s + 555, 4);
  h += Math.pow(ridge, 2.2) * 180 * smoothstep(0.45, 0.75, mMask);
  // Fine detail
  h += fbm(x * 0.012, z * 0.012, s + 31, 3) * 8;
  // Carve basins/lakes: subtract where a low-frequency field is very low
  const lake = fbm(x * 0.0009 - 300, z * 0.0009 + 200, s + 777, 3);
  if (lake < 0.4) {
    const d = (0.4 - lake) / 0.4;
    h -= d * d * 170;
  }
  return h;
}

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Region classification for biome/scenery decisions.
export function regionAt(x, z, seed = WORLD.seed) {
  const h = terrainHeight(x, z, seed);
  const wet = fbm(x * 0.0011 + 500, z * 0.0011 - 400, seed + 202, 3);
  if (h < WORLD.waterLevel + 1) return 'water';
  if (h > 190) return 'peaks';
  if (wet > 0.62) return 'forest';
  if (wet < 0.38) return 'highlands';
  return 'meadow';
}
