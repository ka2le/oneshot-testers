import * as THREE from '../vendor/three.module.js';
import { WORLD, terrainHeight } from './world.js';
import { makeRng, fbm } from './noise.js';

// Scenery: chunk-streamed instanced vegetation + rocks, plus static landmark
// silhouettes (giant trees, towers, floating isles). Vegetation placement is
// deterministic per world-chunk (seed + chunk coords) and clustered by a
// wetness field so forests read as dense groves instead of scattered dots.

const CELL = 256;            // scenery cell size == terrain chunk size
const VIEW_CELLS = 5;        // cells streamed around the camera (5x5)
const FAR_VIEW_CELLS = 8;    // cells kept for distant silhouettes (sparse)

// Per-cell candidate counts. A cell is 256x256 = 65k u^2, so ~40 trees/cell
// reads as a dense grove when clustered.
const CAND_TREES = 46;
const CAND_ROCKS = 7;
const CAND_BUSHES = 16;
const CAND_GRASS = 34;
const CAND_REEDS = 22;

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Wetness field shared with regionAt(): >0.62 forest, <0.38 highlands.
function wetness(x, z, seed) {
  return fbm(x * 0.0011 + 500, z * 0.0011 - 400, seed + 202, 3);
}

// Deterministic per-cell RNG: same cell always yields the same candidates.
function cellRng(cx, cz, salt) {
  return makeRng(((cx * 73856093) ^ (cz * 19349663) ^ (salt * 83492791) ^ WORLD.seed) >>> 0);
}

// ---- Geometry builders ----------------------------------------------------
// All merged into position+normal only; colors come from instanceColor.

function mergeGeometries(list) {
  const nonIndexed = list.map(g => g.index ? g.toNonIndexed() : g);
  let total = 0;
  for (const g of nonIndexed) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const nrm = new Float32Array(total * 3);
  let o = 0;
  for (const g of nonIndexed) {
    g.computeVertexNormals();
    pos.set(g.attributes.position.array, o * 3);
    nrm.set(g.attributes.normal.array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  return out;
}

function makeConiferGeometry() {
  // Trunk + 3 tapered canopy tiers: a readable spire silhouette from afar.
  const geos = [];
  const trunk = new THREE.CylinderGeometry(0.45, 0.85, 5, 5);
  trunk.translate(0, 2.5, 0);
  geos.push(trunk);
  const tiers = [
    { r: 3.6, h: 7.5, y: 6.5 },
    { r: 2.7, h: 6.0, y: 11.0 },
    { r: 1.7, h: 4.5, y: 15.0 },
  ];
  for (const t of tiers) {
    const c = new THREE.ConeGeometry(t.r, t.h, 6);
    c.translate(0, t.y + t.h * 0.35, 0);
    geos.push(c);
  }
  return mergeGeometries(geos);
}

function makeBroadleafGeometry() {
  // Trunk + clustered canopy blobs (wider, rounder crown than conifer).
  const geos = [];
  const trunk = new THREE.CylinderGeometry(0.55, 0.95, 6, 5);
  trunk.translate(0, 3, 0);
  geos.push(trunk);
  const blobs = [
    { x: 0, y: 8.2, z: 0, r: 3.6 },
    { x: 2.4, y: 7.0, z: 1.2, r: 2.5 },
    { x: -2.2, y: 7.4, z: -1.4, r: 2.3 },
    { x: 0.6, y: 9.8, z: -1.8, r: 2.1 },
  ];
  for (const b of blobs) {
    const g = new THREE.IcosahedronGeometry(b.r, 0);
    g.scale(1, 0.85, 1);
    g.translate(b.x, b.y, b.z);
    geos.push(g);
  }
  return mergeGeometries(geos);
}

function makePalmGeometry() {
  // Slanted trunk + drooping frond crown for shorelines.
  const geos = [];
  const trunk = new THREE.CylinderGeometry(0.4, 0.7, 9, 5);
  trunk.translate(0.8, 4.5, 0);
  trunk.rotateZ(-0.12);
  geos.push(trunk);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const frond = new THREE.ConeGeometry(0.9, 5.5, 4);
    frond.scale(1, 1, 0.35);
    frond.rotateZ(Math.PI * 0.42);
    frond.rotateY(a);
    frond.translate(Math.cos(a) * 2.2 + 1.0, 9.2, Math.sin(a) * 2.2);
    geos.push(frond);
  }
  return mergeGeometries(geos);
}

function makeBushGeometry() {
  const g = new THREE.IcosahedronGeometry(1.5, 0);
  g.scale(1.3, 0.8, 1.3);
  g.translate(0, 0.9, 0);
  return mergeGeometries([g]);
}

function makeGrassTuftGeometry() {
  // A few crossed blades: cheap foreground texture.
  const geos = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.ConeGeometry(0.28, 2.6, 3);
    b.translate(0, 1.3, 0);
    b.rotateZ((i - 1) * 0.28);
    b.rotateY(i * 1.9);
    geos.push(b);
  }
  return mergeGeometries(geos);
}

function makeReedGeometry() {
  const geos = [];
  for (let i = 0; i < 4; i++) {
    const r = new THREE.CylinderGeometry(0.06, 0.1, 3.2, 3);
    r.translate((i % 2) * 0.5 - 0.25, 1.6, Math.floor(i / 2) * 0.5 - 0.25);
    r.rotateZ((i % 2 ? 1 : -1) * 0.1);
    geos.push(r);
  }
  return mergeGeometries(geos);
}

function makeRockGeometry() {
  const g = new THREE.DodecahedronGeometry(1.6, 0);
  g.scale(1, 0.7, 1.2);
  return g;
}

function makeGiantTreeGeometry() {
  const geos = [];
  const trunk = new THREE.CylinderGeometry(3, 5.5, 46, 7);
  trunk.translate(0, 23, 0);
  geos.push(trunk);
  // Buttress roots for a grounded silhouette.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const root = new THREE.CylinderGeometry(0.8, 2.6, 9, 5);
    root.translate(Math.cos(a) * 3.4, 4, Math.sin(a) * 3.4);
    root.rotateZ(Math.cos(a) * 0.35);
    root.rotateX(-Math.sin(a) * 0.35);
    geos.push(root);
  }
  // Layered canopy: big central mass + satellite blobs at varied heights.
  const blobs = [
    { x: 0, y: 48, z: 0, r: 11 },
    { x: 9, y: 42, z: 4, r: 8 },
    { x: -8, y: 45, z: -5, r: 7.5 },
    { x: 3, y: 55, z: -7, r: 6.5 },
    { x: -4, y: 52, z: 8, r: 6 },
    { x: 11, y: 50, z: -9, r: 5 },
  ];
  for (const b of blobs) {
    const g = new THREE.IcosahedronGeometry(b.r, 1);
    g.scale(1, 0.8, 1);
    g.translate(b.x, b.y, b.z);
    geos.push(g);
  }
  return mergeGeometries(geos);
}

function makeTowerGeometry() {
  // Stone keep: tapered body, battlement ring, tall conical roof, banner pole.
  const geos = [];
  const body = new THREE.CylinderGeometry(3.2, 4.6, 28, 8);
  body.translate(0, 14, 0);
  geos.push(body);
  const ring = new THREE.CylinderGeometry(4.4, 4.4, 2.2, 8);
  ring.translate(0, 28.5, 0);
  geos.push(ring);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const merlon = new THREE.BoxGeometry(1.4, 2.2, 1.4);
    merlon.translate(Math.cos(a) * 4.0, 30.6, Math.sin(a) * 4.0);
    geos.push(merlon);
  }
  const roof = new THREE.ConeGeometry(4.8, 12, 8);
  roof.translate(0, 37, 0);
  geos.push(roof);
  const pole = new THREE.CylinderGeometry(0.15, 0.15, 6, 4);
  pole.translate(0, 45, 0);
  geos.push(pole);
  return mergeGeometries(geos);
}

function makeFloatIslandGeometry() {
  // Rocky underside cone + grassy top + a few hanging root spikes.
  const geos = [];
  const top = new THREE.CylinderGeometry(15, 7, 6, 9);
  top.translate(0, 3, 0);
  geos.push(top);
  const bottom = new THREE.ConeGeometry(7, 22, 9);
  bottom.rotateX(Math.PI);
  bottom.translate(0, -11, 0);
  geos.push(bottom);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.7;
    const spike = new THREE.ConeGeometry(1.4, 9, 5);
    spike.rotateX(Math.PI);
    spike.translate(Math.cos(a) * 4, -16 - i * 3, Math.sin(a) * 4);
    geos.push(spike);
  }
  return mergeGeometries(geos);
}

// ---- Placement ------------------------------------------------------------

function placeInCell(cx, cz, seed, count, rng, filter) {
  // Jittered grid placement inside the cell: avoids clumping artifacts of
  // pure random sampling while staying deterministic.
  const out = [];
  const side = Math.ceil(Math.sqrt(count));
  const step = CELL / side;
  let guard = count * 30;
  for (let i = 0; i < count && guard-- > 0; ) {
    const gx = i % side, gz = Math.floor(i / side);
    const x = cx * CELL + (gx + 0.15 + rng() * 0.7) * step;
    const z = cz * CELL + (gz + 0.15 + rng() * 0.7) * step;
    if (Math.abs(x) > WORLD.half - 8 || Math.abs(z) > WORLD.half - 8) continue;
    const h = terrainHeight(x, z, seed);
    if (!filter(h, x, z)) continue;
    out.push({ x, y: h, z });
    i++;
  }
  return out;
}

export class Scenery {
  constructor(scene, seed = WORLD.seed) {
    this.scene = scene;
    this.seed = seed;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.meshes = [];
    this.landmarks = []; // {pos:Vector3, kind, collected}
    this.cells = new Map(); // "cx,cz" -> {meshes:[...]}
    this.centerKey = null;
    this.floatMeshes = []; // for bobbing animation
    this._buildStaticLandmarks();
  }

  // Static, always-present landmark silhouettes (these are the objectives).
  _buildStaticLandmarks() {
    const s = this.seed;
    const wl = WORLD.waterLevel;
    const rng = makeRng(s + 4242);

    const giantMat = new THREE.MeshLambertMaterial({ color: 0x5a4630 });
    const giantGeo = makeGiantTreeGeometry();
    const giants = this._scatterStatic(26, s, wl + 6, 150, 'forest', rng);
    for (const p of giants) {
      const m = new THREE.Mesh(giantGeo, giantMat);
      const sc = 0.9 + rng() * 0.8;
      m.position.set(p.x, p.y, p.z);
      m.scale.setScalar(sc);
      m.rotation.y = rng() * Math.PI * 2;
      this.group.add(m);
      this.landmarks.push({ pos: new THREE.Vector3(p.x, p.y + 58 * sc, p.z), kind: 'giant', collected: false });
    }

    const towerMat = new THREE.MeshLambertMaterial({ color: 0x9a94a6 });
    const towerGeo = makeTowerGeometry();
    const towers = this._scatterStatic(14, s, wl + 10, 205, null, rng);
    for (const p of towers) {
      const m = new THREE.Mesh(towerGeo, towerMat);
      const sc = 1.0 + rng() * 0.7;
      m.position.set(p.x, p.y - 1, p.z);
      m.scale.setScalar(sc);
      m.rotation.y = rng() * Math.PI * 2;
      this.group.add(m);
      this.landmarks.push({ pos: new THREE.Vector3(p.x, p.y + 40 * sc, p.z), kind: 'tower', collected: false });
    }

    const floatMat = new THREE.MeshLambertMaterial({ color: 0x8a7fa0 });
    const floatGeo = makeFloatIslandGeometry();
    const floats = [];
    let guard = 400;
    while (floats.length < 18 && guard-- > 0) {
      const x = (rng() * 2 - 1) * WORLD.half * 0.9;
      const z = (rng() * 2 -1) * WORLD.half * 0.9;
      const h = terrainHeight(x, z, s);
      if (h < wl) continue;
      floats.push({ x, y: h + 90 + rng() * 120, z });
    }
    for (const p of floats) {
      const m = new THREE.Mesh(floatGeo, floatMat);
      const sc = 0.7 + rng() * 0.9;
      m.position.set(p.x, p.y, p.z);
      m.scale.setScalar(sc);
      m.rotation.y = rng() * Math.PI * 2;
      this.group.add(m);
      this.floatMeshes.push({ mesh: m, baseY: p.y, phase: rng() * Math.PI * 2, speed: 0.3 + rng() * 0.4 });
      this.landmarks.push({ pos: new THREE.Vector3(p.x, p.y + 10 * sc, p.z), kind: 'float', collected: false });
    }
  }

  _scatterStatic(count, seed, minH, maxH, regionKind, rng) {
    const out = [];
    let guard = count * 60;
    while (out.length < count && guard-- > 0) {
      const x = (rng() * 2 - 1) * WORLD.half * 0.98;
      const z = (rng() * 2 - 1) * WORLD.half * 0.98;
      const h = terrainHeight(x, z, seed);
      if (h < minH || h > maxH) continue;
      if (regionKind === 'forest') {
        const wet = wetness(x, z, seed);
        if (wet <= 0.62) continue;
      } else if (regionKind) {
        // towers prefer highlands/peaks/meadow: skip deep forest and water
        const wet = wetness(x, z, seed);
        if (wet > 0.62 || h < WORLD.waterLevel + 10) continue;
      }
      out.push({ x, y: h, z });
    }
    return out;
  }

  // ---- Chunk-streamed vegetation ------------------------------------------

  _cellKey(cx, cz) { return cx + ',' + cz; }

  update(px, pz) {
    const ccx = Math.round(px / CELL);
    const ccz = Math.round(pz / CELL);
    const ck = this._cellKey(ccx, ccz);
    if (ck === this.centerKey) return;
    this.centerKey = ck;

    const needed = new Set();
    const r = Math.floor(VIEW_CELLS / 2);
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const cx = ccx + dx, cz = ccz + dz;
        const k = this._cellKey(cx, cz);
        needed.add(k);
        if (!this.cells.has(k)) this._buildCell(cx, cz);
      }
    }
    for (const [k, cell] of this.cells) {
      if (needed.has(k)) continue;
      // Keep a sparse far ring? Simpler: drop everything outside the view.
      for (const m of cell.meshes) {
        this.group.remove(m);
        m.geometry.dispose();
        m.material.dispose();
      }
      this.cells.delete(k);
    }
  }

  _buildCell(cx, cz) {
    const s = this.seed;
    const wl = WORLD.waterLevel;
    const rng = cellRng(cx, cz, 7);
    const meshes = [];

    // Sample the cell's wetness/height character once for biome mixing.
    const ox = cx * CELL + CELL / 2, oz = cz * CELL + CELL / 2;
    const wet = wetness(ox, oz, s);
    const centerH = terrainHeight(ox, oz, s);
    const isForest = wet > 0.62 && centerH > wl + 3 && centerH < 170;
    const isHighland = wet < 0.38 && centerH > wl + 3;

    // --- Trees: clustered by wetness, species mixed by local moisture -------
    const treeFilter = (h) => h > wl + 2.5 && h < 172;
    const treeSpots = placeInCell(cx, cz, s, CAND_TREES, rng, treeFilter);
    // Cluster: keep trees where a finer wetness field is high (groves), thin
    // out elsewhere so meadows aren't bare but forests are dense.
    const kept = [];
    for (const p of treeSpots) {
      const localWet = wetness(p.x, p.z, s);
      const density = smoothstep(0.42, 0.68, localWet);
      if (rng() < density * 0.92 + 0.06) kept.push(p);
    }
    if (kept.length) {
      const conifers = [], broads = [], palms = [];
      for (const p of kept) {
        const shore = p.y < wl + 7;
        const localWet = wetness(p.x, p.z, s);
        if (shore && rng() < 0.55) palms.push(p);
        else if (localWet > 0.66 || rng() < 0.45) conifers.push(p);
        else broads.push(p);
      }
      const treeMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
      if (conifers.length) meshes.push(this._instanced(makeConiferGeometry(), treeMat, conifers, rng, [0.75, 1.9], (r) => {
        // Deep green conifers with slight hue/alt variation.
        return new THREE.Color().setHSL(0.31 + r() * 0.05, 0.42 + r() * 0.18, 0.16 + r() * 0.1);
      }));
      if (broads.length) meshes.push(this._instanced(makeBroadleafGeometry(), treeMat.clone(), broads, rng, [0.7, 1.6], (r) => {
        return new THREE.Color().setHSL(0.24 + r() * 0.09, 0.45 + r() * 0.2, 0.24 + r() * 0.14);
      }));
      if (palms.length) meshes.push(this._instanced(makePalmGeometry(), treeMat.clone(), palms, rng, [0.8, 1.4], (r) => {
        return new THREE.Color().setHSL(0.27 + r() * 0.05, 0.5, 0.3 + r() * 0.1);
      }));
    }

    // --- Bushes: understorey in forest/meadow ------------------------------
    const bushFilter = (h) => h > wl + 2 && h < 175;
    const bushSpots = placeInCell(cx, cz, s, CAND_BUSHES, rng, bushFilter);
    const bushes = bushSpots.filter(() => rng() < (isForest ? 0.8 : isHighland ? 0.3 : 0.5));
    if (bushes.length) {
      meshes.push(this._instanced(makeBushGeometry(), new THREE.MeshLambertMaterial({ color: 0xffffff }), bushes, rng, [0.6, 1.7], (r) => {
        return new THREE.Color().setHSL(0.26 + r() * 0.08, 0.4 + r() * 0.2, 0.2 + r() * 0.12);
      }));
    }

    // --- Grass tufts: foreground texture on gentle land --------------------
    const grassFilter = (h) => h > wl + 1.5 && h < 185;
    const grassSpots = placeInCell(cx, cz, s, CAND_GRASS, rng, grassFilter);
    const grass = grassSpots.filter(() => rng() < (isHighland ? 0.35 : 0.7));
    if (grass.length) {
      meshes.push(this._instanced(makeGrassTuftGeometry(), new THREE.MeshLambertMaterial({ color: 0xffffff }), grass, rng, [0.7, 1.6], (r) => {
        return new THREE.Color().setHSL(0.22 + r() * 0.1, 0.45 + r() * 0.2, 0.3 + r() * 0.14);
      }));
    }

    // --- Reeds: shoreline band ---------------------------------------------
    const reedFilter = (h) => h > wl - 1 && h < wl + 5;
    const reedSpots = placeInCell(cx, cz, s, CAND_REEDS, rng, reedFilter);
    if (reedSpots.length) {
      meshes.push(this._instanced(makeReedGeometry(), new THREE.MeshLambertMaterial({ color: 0x8a9a4a }), reedSpots, rng, [0.7, 1.5], null));
    }

    // --- Rocks: scattered, more on highlands/slopes ------------------------
    const rockFilter = (h) => h > wl + 0.5 && h < 215;
    const rockSpots = placeInCell(cx, cz, s, CAND_ROCKS, rng, rockFilter);
    const rocks = rockSpots.filter(() => rng() < (isHighland ? 0.9 : 0.5));
    if (rocks.length) {
      meshes.push(this._instanced(makeRockGeometry(), new THREE.MeshLambertMaterial({ color: 0xffffff }), rocks, rng, [0.5, 2.6], (r) => {
        const g = 0.38 + r() * 0.16;
        return new THREE.Color().setRGB(g, g * 0.96, g * 0.9);
      }));
    }

    this.cells.set(this._cellKey(cx, cz), { meshes });
    for (const m of meshes) this.group.add(m);
  }

  _instanced(geo, mat, spots, rng, scaleRange, colorFn) {
    const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const col = new THREE.Color();
    for (let i = 0; i < spots.length; i++) {
      const p = spots[i];
      const sc = scaleRange[0] + rng() * (scaleRange[1] - scaleRange[0]);
      e.set((rng() - 0.5) * 0.12, rng() * Math.PI * 2, (rng() - 0.5) * 0.12);
      q.setFromEuler(e);
      v.set(p.x, p.y - 0.3, p.z);
      s.set(sc, sc * (0.85 + rng() * 0.35), sc);
      m.compose(v, q, s);
      mesh.setMatrixAt(i, m);
      if (colorFn) { col.copy(colorFn(rng)); mesh.setColorAt(i, col); }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    // Cull per-cell: cells outside the frustum are skipped by the renderer.
    mesh.frustumCulled = true;
    this.meshes.push(mesh);
    return mesh;
  }

  // Per-frame animation: bob floating islands gently.
  animate(t) {
    for (const f of this.floatMeshes) {
      f.mesh.position.y = f.baseY + Math.sin(t * f.speed + f.phase) * 2.5;
    }
  }

  dispose() {
    this.scene.remove(this.group);
    for (const [, cell] of this.cells) {
      for (const m of cell.meshes) { m.geometry.dispose(); m.material.dispose(); }
    }
    this.cells.clear();
    this.meshes.length = 0;
    this.landmarks.length = 0;
  }
}
