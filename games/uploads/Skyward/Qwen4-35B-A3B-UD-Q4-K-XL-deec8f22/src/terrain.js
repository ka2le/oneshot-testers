import * as THREE from '../vendor/three.module.js';
import { WORLD, terrainHeight } from './world.js';
import { fbm } from './noise.js';

// Builds a chunked terrain mesh. Each chunk is a PlaneGeometry displaced by
// the height field, with vertex colors from altitude/slope/biome. Chunks are
// pooled and re-positioned around the camera (infinite-ish world within bounds).

const CHUNK = 256;        // world units per chunk
const SEGS = 32;          // segments per side
export const CHUNKS_PER_SIDE = 7; // 7x7 = 49 chunks visible

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Wetness field shared with scenery placement so terrain tint and vegetation
// agree: wet ground reads as deep forest floor, dry as sun-bleached grass.
function wetness(x, z, seed) {
  return fbm(x * 0.0011 + 500, z * 0.0011 - 400, seed + 202, 3);
}

const _c = new THREE.Color();

function colorFor(h, slope, wet, x, z, seed, out) {
  const wl = WORLD.waterLevel;
  // Fine mottling so large flats never read as one flat color.
  const mot = fbm(x * 0.02 + 11, z * 0.02 - 7, seed + 61, 2);

  if (h < wl - 6) { out.setRGB(0.09, 0.20, 0.28); return; }        // deep bed
  if (h < wl + 1.5) {                                               // shore sand
    const t = smoothstep(wl - 6, wl + 1.5, h);
    out.setRGB(0.62 + t * 0.2, 0.56 + t * 0.18, 0.40 + t * 0.16);
    return;
  }
  if (h > 195) {                                                    // snow caps
    const t = smoothstep(195, 225, h);
    out.setRGB(0.86 + t * 0.1, 0.88 + t * 0.09, 0.92 + t * 0.06);
    return;
  }
  if (h > 155) {                                                    // rock -> snow band
    const t = smoothstep(155, 195, h);
    const r = 0.40 + t * 0.46, g = 0.37 + t * 0.5, b = 0.34 + t * 0.56;
    out.setRGB(r, g, b);
    return;
  }
  if (slope > 0.62) {                                               // steep cliff rock
    const t = smoothstep(0.62, 0.85, slope);
    out.setRGB(0.40 + t * 0.06, 0.36 + t * 0.05, 0.32 + t * 0.05);
    return;
  }

  // Land: blend forest floor <-> meadow grass by wetness, then tint by altitude.
  const forest = smoothstep(0.5, 0.68, wet);
  const dry = smoothstep(0.42, 0.3, wet);
  // base greens
  let r = 0.20 + forest * -0.06 + dry * 0.14;
  let g = 0.36 + forest * -0.08 + dry * 0.10;
  let b = 0.16 + forest * -0.02 + dry * 0.02;
  // altitude darkening toward the treeline and a warm highland cast
  const alt = smoothstep(120, 185, h);
  r += alt * 0.10; g += alt * 0.04; b += alt * -0.02;
  // mottling
  const m = (mot - 0.5) * 0.10;
  out.setRGB(
    Math.max(0, r + m),
    Math.max(0, g + m * 0.8),
    Math.max(0, b + m * 0.5)
  );
}

export function buildChunkGeometry(cx, cz, seed) {
  const geo = new THREE.PlaneGeometry(CHUNK, CHUNK, SEGS, SEGS);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const ox = cx * CHUNK, oz = cz * CHUNK;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + ox;
    const z = pos.getZ(i) + oz;
    const h = terrainHeight(x, z, seed);
    pos.setY(i, h);
  }
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + ox;
    const z = pos.getZ(i) + oz;
    const h = pos.getY(i);
    const slope = 1 - nrm.getY(i); // 0 flat .. ~1 vertical
    const wet = wetness(x, z, seed);
    colorFor(h, slope, wet, x, z, seed, c);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

export class TerrainField {
  constructor(scene, seed = WORLD.seed) {
    this.scene = scene;
    this.seed = seed;
    this.material = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.chunks = new Map(); // key "cx,cz" -> Mesh
    this.centerKey = null;
  }

  key(cx, cz) { return cx + ',' + cz; }

  update(px, pz) {
    const ccx = Math.round(px / CHUNK);
    const ccz = Math.round(pz / CHUNK);
    const ck = this.key(ccx, ccz);
    if (ck === this.centerKey) return;
    this.centerKey = ck;

    const needed = new Set();
    const r = Math.floor(CHUNKS_PER_SIDE / 2);
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const cx = ccx + dx, cz = ccz + dz;
        const k = this.key(cx, cz);
        needed.add(k);
        if (!this.chunks.has(k)) {
          const geo = buildChunkGeometry(cx, cz, this.seed);
          const mesh = new THREE.Mesh(geo, this.material);
          mesh.position.set(cx * CHUNK, 0, cz * CHUNK);
          mesh.matrixAutoUpdate = false;
          mesh.updateMatrix();
          this.scene.add(mesh);
          this.chunks.set(k, mesh);
        }
      }
    }
    // remove far chunks
    for (const [k, mesh] of this.chunks) {
      if (!needed.has(k)) {
        this.scene.remove(mesh);
        mesh.geometry.dispose();
        this.chunks.delete(k);
      }
    }
  }

  dispose() {
    for (const [, mesh] of this.chunks) {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
    }
    this.chunks.clear();
    this.material.dispose();
  }
}
