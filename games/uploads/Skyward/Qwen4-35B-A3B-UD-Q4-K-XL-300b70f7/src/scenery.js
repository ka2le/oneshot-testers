import * as THREE from '../vendor/three.module.js';
import { WORLD, terrainHeight, regionAt } from './world.js';
import { makeRng } from './noise.js';

// Scenery: instanced trees, rocks, giant trees, towers and floating islands.
// Placement is deterministic from the seed and restricted to valid regions.

const TREE_COUNT = 1800;
const ROCK_COUNT = 350;
const GIANT_TREE_COUNT = 26;
const TOWER_COUNT = 14;
const FLOAT_COUNT = 18;

function scatterPositions(count, seed, minH, maxH, regions) {
  const rng = makeRng(seed);
  const out = [];
  let guard = count * 40;
  while (out.length < count && guard-- > 0) {
    const x = (rng() * 2 - 1) * WORLD.half * 0.98;
    const z = (rng() * 2 - 1) * WORLD.half * 0.98;
    const h = terrainHeight(x, z, seed);
    if (h < minH || h > maxH) continue;
    if (regions && !regions.includes(regionAt(x, z, seed))) continue;
    out.push({ x, y: h, z });
  }
  return out;
}

function makeTreeGeometry() {
  // Conifer-ish: trunk + 2 cone tiers merged.
  const geos = [];
  const trunk = new THREE.CylinderGeometry(0.5, 0.8, 4, 5);
  trunk.translate(0, 2, 0);
  geos.push(trunk);
  const c1 = new THREE.ConeGeometry(3.2, 7, 6);
  c1.translate(0, 7, 0);
  geos.push(c1);
  const c2 = new THREE.ConeGeometry(2.2, 5, 6);
  c2.translate(0, 11, 0);
  geos.push(c2);
  return mergeGeometries(geos);
}

function makeBroadleafGeometry() {
  const geos = [];
  const trunk = new THREE.CylinderGeometry(0.6, 0.9, 5, 5);
  trunk.translate(0, 2.5, 0);
  geos.push(trunk);
  const canopy = new THREE.IcosahedronGeometry(3.4, 0);
  canopy.scale(1, 0.8, 1);
  canopy.translate(0, 7, 0);
  geos.push(canopy);
  return mergeGeometries(geos);
}

function makeRockGeometry() {
  const g = new THREE.DodecahedronGeometry(1.6, 0);
  g.scale(1, 0.7, 1.2);
  return g;
}

function makeGiantTreeGeometry() {
  const geos = [];
  const trunk = new THREE.CylinderGeometry(3, 5, 40, 7);
  trunk.translate(0, 20, 0);
  geos.push(trunk);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const r = 10 + (i % 2) * 4;
    const blob = new THREE.IcosahedronGeometry(9 - (i % 3) * 2, 1);
    blob.translate(Math.cos(a) * r * 0.5, 40 + (i % 2) * 6, Math.sin(a) * r * 0.5);
    geos.push(blob);
  }
  return mergeGeometries(geos);
}

function makeTowerGeometry() {
  const geos = [];
  const body = new THREE.CylinderGeometry(3, 4, 26, 8);
  body.translate(0, 13, 0);
  geos.push(body);
  const roof = new THREE.ConeGeometry(4.4, 9, 8);
  roof.translate(0, 30, 0);
  geos.push(roof);
  return mergeGeometries(geos);
}

function makeFloatIslandGeometry() {
  const geos = [];
  const top = new THREE.CylinderGeometry(14, 6, 6, 9);
  top.translate(0, 3, 0);
  geos.push(top);
  const bottom = new THREE.ConeGeometry(6, 18, 9);
  bottom.rotateX(Math.PI);
  bottom.translate(0, -9, 0);
  geos.push(bottom);
  return mergeGeometries(geos);
}

// Minimal merge for non-indexed geometries with position+normal only.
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

function instancedFrom(geo, mat, positions, seedOffset, scaleRange, colorFn) {
  const mesh = new THREE.InstancedMesh(geo, mat, positions.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  const col = new THREE.Color();
  const rng = makeRng(1000 + seedOffset);
  for (let i = 0; i < positions.length; i++) {
    const p = positions[i];
    const sc = scaleRange[0] + rng() * (scaleRange[1] - scaleRange[0]);
    e.set(0, rng() * Math.PI * 2, 0);
    q.setFromEuler(e);
    v.set(p.x, p.y, p.z);
    s.set(sc, sc * (0.85 + rng() * 0.3), sc);
    m.compose(v, q, s);
    mesh.setMatrixAt(i, m);
    if (colorFn) { col.copy(colorFn(rng)); mesh.setColorAt(i, col); }
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.frustumCulled = false;
  return mesh;
}

export class Scenery {
  constructor(scene, seed = WORLD.seed) {
    this.scene = scene;
    this.seed = seed;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.meshes = [];
    this.landmarks = []; // {pos:Vector3, kind, collected}
    this._build();
  }

  _add(geo, mat, positions, seedOff, scaleRange, colorFn) {
    const mesh = instancedFrom(geo, mat, positions, seedOff, scaleRange, colorFn);
    this.group.add(mesh);
    this.meshes.push(mesh);
    return mesh;
  }

  _build() {
    const s = this.seed;
    const wl = WORLD.waterLevel;

    // Trees in forest/meadow regions above water
    const treePos = scatterPositions(TREE_COUNT, s, wl + 3, 165, ['forest', 'meadow']);
    const treeMat = new THREE.MeshLambertMaterial({ vertexColors: false });
    const coniferGeo = makeTreeGeometry();
    const broadGeo = makeBroadleafGeometry();
    // split trees between conifer and broadleaf by wetness proxy (x parity of index)
    const conifers = treePos.filter((_, i) => i % 3 !== 0);
    const broads = treePos.filter((_, i) => i % 3 === 0);
    this._add(coniferGeo, treeMat, conifers, 11, [0.8, 1.7],
      (rng) => new THREE.Color().setHSL(0.32 + rng() * 0.06, 0.5, 0.22 + rng() * 0.1));
    this._add(broadGeo, treeMat.clone(), broads, 12, [0.8, 1.6],
      (rng) => new THREE.Color().setHSL(0.26 + rng() * 0.08, 0.55, 0.3 + rng() * 0.12));

    // Rocks anywhere above water
    const rockPos = scatterPositions(ROCK_COUNT, s, wl + 1, 210, null);
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x6b6560 });
    this._add(makeRockGeometry(), rockMat, rockPos, 13, [0.6, 2.4], null);

    // Giant trees in forest regions — landmarks of scale
    const giantPos = scatterPositions(GIANT_TREE_COUNT, s, wl + 6, 150, ['forest']);
    const giantMat = new THREE.MeshLambertMaterial({ color: 0x4a3b28 });
    this._add(makeGiantTreeGeometry(), giantMat, giantPos, 14, [1.0, 1.8], null);
    for (const p of giantPos) {
      this.landmarks.push({ pos: new THREE.Vector3(p.x, p.y + 55, p.z), kind: 'giant', collected: false });
    }

    // Towers on highlands/peaks
    const towerPos = scatterPositions(TOWER_COUNT, s, wl + 10, 200, ['highlands', 'peaks', 'meadow']);
    const towerMat = new THREE.MeshLambertMaterial({ color: 0x8f8a99 });
    this._add(makeTowerGeometry(), towerMat, towerPos, 15, [1.0, 1.6], null);
    for (const p of towerPos) {
      this.landmarks.push({ pos: new THREE.Vector3(p.x, p.y + 34, p.z), kind: 'tower', collected: false });
    }

    // Floating islands above terrain — magical landmarks
    const floatRng = makeRng(s + 90);
    const floatPos = [];
    let guard = 400;
    while (floatPos.length < FLOAT_COUNT && guard-- > 0) {
      const x = (floatRng() * 2 - 1) * WORLD.half * 0.9;
      const z = (floatRng() * 2 - 1) * WORLD.half * 0.9;
      const h = terrainHeight(x, z, s);
      if (h < wl) continue;
      floatPos.push({ x, y: h + 90 + floatRng() * 120, z });
    }
    const floatMat = new THREE.MeshLambertMaterial({ color: 0x7a6f8f });
    this._add(makeFloatIslandGeometry(), floatMat, floatPos, 16, [0.7, 1.5], null);
    for (const p of floatPos) {
      this.landmarks.push({ pos: new THREE.Vector3(p.x, p.y + 8, p.z), kind: 'float', collected: false });
    }
  }

  update() { /* static world; nothing per-frame */ }

  dispose() {
    this.scene.remove(this.group);
    for (const m of this.meshes) { m.geometry.dispose(); m.material.dispose(); }
    this.meshes.length = 0;
    this.landmarks.length = 0;
  }
}
