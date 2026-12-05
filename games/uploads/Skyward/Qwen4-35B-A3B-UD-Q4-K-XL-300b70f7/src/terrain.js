import * as THREE from '../vendor/three.module.js';
import { WORLD, terrainHeight } from './world.js';

// Builds a chunked terrain mesh. Each chunk is a PlaneGeometry displaced by
// the height field, with vertex colors from altitude/slope. Chunks are pooled
// and re-positioned around the camera (infinite-ish world within bounds).

const CHUNK = 256;        // world units per chunk
const SEGS = 32;          // segments per side
export const CHUNKS_PER_SIDE = 7; // 7x7 = 49 chunks visible

function colorFor(h, slope, out) {
  // Palette: deep water handled separately; land by altitude + slope.
  const wl = WORLD.waterLevel;
  if (h < wl - 6) { out.setRGB(0.10, 0.22, 0.30); return; }      // deep bed
  if (h < wl + 2) { out.setRGB(0.76, 0.70, 0.52); return; }      // sand/shore
  if (h > 185) { out.setRGB(0.92, 0.93, 0.96); return; }         // snow caps
  if (h > 150) {
    const t = (h - 150) / 35;
    out.setRGB(0.45 + t * 0.4, 0.42 + t * 0.45, 0.40 + t * 0.5); // rock -> snow
    return;
  }
  if (slope > 0.55) { out.setRGB(0.42, 0.38, 0.34); return; }    // steep rock
  // grassland with subtle variation
  const g = 0.5 + 0.5 * Math.sin(h * 0.11);
  out.setRGB(0.24 + g * 0.06, 0.42 + g * 0.08, 0.20 + g * 0.04);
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
    colorFor(h, slope, c);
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
