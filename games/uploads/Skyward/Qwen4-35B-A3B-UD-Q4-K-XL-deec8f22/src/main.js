import * as THREE from '../vendor/three.module.js';
import { WORLD, terrainHeight } from './world.js';
import { TerrainField } from './terrain.js';
import { Scenery } from './scenery.js';

// ---- Flight state ----
const state = {
  pos: new THREE.Vector3(0, 160, 600),
  yaw: Math.PI,          // facing -z initially? we'll define forward as -z rotated by yaw
  pitch: 0,
  roll: 0,               // visual bank
  speed: 90,
  targetSpeed: 90,
  minSpeed: 40,
  maxSpeed: 220,
  boost: false,
  brake: false,
  collected: 0,
  total: 0,
  started: false,
  finished: false,
  seed: 1337,
};

const keys = Object.create(null);
let renderer, scene, camera, terrain, scenery, water, sky, sun;
let landmarkGroup, markerGroup;
let lastT = 0;
let frameAccum = 0, frameCount = 0;
let basePixelRatio = 1;
let hudEls = {};
let compassEl, progressEl, speedEl, altEl, msgEl, restartBtn, startOverlay;
let audioCtx = null;
let markerCullRadius = 1400;

const FORWARD = new THREE.Vector3();
const _v = new THREE.Vector3();

function init() {
  const canvas = document.getElementById('game');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  basePixelRatio = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(basePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fc6e8);
  scene.fog = new THREE.Fog(0x9fc6e8, 600, 2600);

  camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.5, 4000);

  // Lights
  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x3a4a2a, 0.9);
  scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff2d8, 1.5);
  sun.position.set(400, 600, 200);
  scene.add(sun);

  // World
  terrain = new TerrainField(scene, state.seed);
  scenery = new Scenery(scene, state.seed);
  state.total = scenery.landmarks.length;

  buildWater();
  buildSky();
  buildLandmarkMarkers();

  hudEls = {
    progress: document.getElementById('progress'),
    speed: document.getElementById('speed'),
    alt: document.getElementById('alt'),
    msg: document.getElementById('msg'),
    compass: document.getElementById('compass-needle'),
  };
  restartBtn = document.getElementById('restart');
  startOverlay = document.getElementById('start-overlay');
  progressEl = hudEls.progress;
  speedEl = hudEls.speed;
  altEl = hudEls.alt;
  msgEl = hudEls.msg;

  bindInput();
  window.addEventListener('resize', onResize);
  onResize();

  resetFlight();
  requestAnimationFrame(loop);
}

function buildWater() {
  const geo = new THREE.PlaneGeometry(WORLD.size * 1.6, WORLD.size * 1.6, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshLambertMaterial({
    color: 0x2a6f8f, transparent: true, opacity: 0.85,
  });
  water = new THREE.Mesh(geo, mat);
  water.position.y = WORLD.waterLevel;
  scene.add(water);
}

function buildSky() {
  // Layered atmospheric depth: gradient dome + distant haze rings.
  const skyGeo = new THREE.SphereGeometry(3200, 16, 10);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x3a7bd5) },
      midColor: { value: new THREE.Color(0x9fc6e8) },
      bottomColor: { value: new THREE.Color(0xf7d9b0) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
    `,
    fragmentShader: `
      uniform vec3 topColor; uniform vec3 midColor; uniform vec3 bottomColor;
      varying vec3 vPos;
      void main(){
        float h = normalize(vPos).y;
        vec3 col;
        if (h > 0.0) col = mix(midColor, topColor, pow(h, 0.6));
        else col = mix(midColor, bottomColor, pow(-h, 0.5));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  // Distant mountain silhouette ring for depth
  const ringGeo = new THREE.CylinderGeometry(2900, 2900, 500, 32, 1, true);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x7fa8c9, side: THREE.BackSide, fog: false,
    transparent: true, opacity: 0.55, depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 120;
  scene.add(ring);
}

function buildLandmarkMarkers() {
  landmarkGroup = new THREE.Group();
  scene.add(landmarkGroup);
  markerGroup = new THREE.Group();
  scene.add(markerGroup);

  const glowGeo = new THREE.SphereGeometry(6, 8, 6);
  const ringGeo = new THREE.TorusGeometry(14, 1.2, 6, 20);

  for (const lm of scenery.landmarks) {
    const g = new THREE.Group();
    const glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({
      color: lm.kind === 'float' ? 0x9be7ff : lm.kind === 'tower' ? 0xffd36e : 0xb6ff9c,
      transparent: true, opacity: 0.85,
    }));
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.6,
    }));
    g.add(glow); g.add(ring);
    g.position.copy(lm.pos);
    lm.marker = g;
    lm.ring = ring;
    landmarkGroup.add(g);
  }
}

function resetFlight() {
  state.pos.set(0, 170, 700);
  state.yaw = Math.PI;
  state.pitch = -0.05;
  state.roll = 0;
  state.speed = 90;
  state.targetSpeed = 90;
  state.collected = 0;
  state.finished = false;
  for (const lm of scenery.landmarks) {
    lm.collected = false;
    if (lm.marker) { lm.marker.visible = true; lm.marker.scale.setScalar(1); }
  }
  markerCullRadius = 1400;
  updateHud(true);
}

function bindInput() {
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'KeyR') resetFlight();
    if (!state.started && (e.code === 'Space' || e.code === 'Enter')) beginFlight();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  // Touch: left half = steer (drag), right half = throttle buttons handled via DOM
  const canvas = renderer.domElement;
  let touchId = null, tx = 0, ty = 0;
  canvas.addEventListener('touchstart', (e) => {
    if (!state.started) { beginFlight(); return; }
    const t = e.changedTouches[0];
    touchId = t.identifier; tx = t.clientX; ty = t.clientY;
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    if (touchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier !== touchId) continue;
      const dx = (t.clientX - tx) / window.innerWidth;
      const dy = (t.clientY - ty) / window.innerHeight;
      tx = t.clientX; ty = t.clientY;
      touchSteer.x = clamp(touchSteer.x + dx * 2.2, -1, 1);
      touchSteer.y = clamp(touchSteer.y + dy * 2.2, -1, 1);
    }
    e.preventDefault();
  }, { passive: false });
  const endTouch = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === touchId) { touchId = null; touchSteer.x = 0; touchSteer.y = 0; }
    }
  };
  canvas.addEventListener('touchend', endTouch);
  canvas.addEventListener('touchcancel', endTouch);

  // On-screen buttons
  const bindHold = (id, prop) => {
    const el = document.getElementById(id);
    if (!el) return;
    const on = (e) => { state[prop] = true; e.preventDefault(); };
    const off = (e) => { state[prop] = false; e.preventDefault(); };
    el.addEventListener('touchstart', on, { passive: false });
    el.addEventListener('touchend', off);
    el.addEventListener('touchcancel', off);
    el.addEventListener('mousedown', on);
    window.addEventListener('mouseup', off);
  };
  bindHold('btn-boost', 'boost');
  bindHold('btn-brake', 'brake');

  restartBtn.addEventListener('click', () => { resetFlight(); });
  startOverlay.addEventListener('click', () => beginFlight());
}

const touchSteer = { x: 0, y: 0 };

function beginFlight() {
  if (state.started) return;
  state.started = true;
  startOverlay.classList.add('hidden');
  initAudio();
}

function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

function updateFlight(dt) {
  // Input -> desired pitch/yaw rates
  let steerX = 0, steerY = 0;
  if (keys['ArrowLeft'] || keys['KeyA']) steerX -= 1;
  if (keys['ArrowRight'] || keys['KeyD']) steerX += 1;
  if (keys['ArrowUp'] || keys['KeyW']) steerY -= 1;   // up = nose down? we treat up as climb
  if (keys['ArrowDown'] || keys['KeyS']) steerY += 1;
  steerX += touchSteer.x;
  steerY += touchSteer.y;
  steerX = clamp(steerX, -1, 1);
  steerY = clamp(steerY, -1, 1);

  // Speed control
  if (keys['ShiftLeft'] || keys['ShiftRight'] || state.boost) state.targetSpeed = state.maxSpeed;
  else if (keys['ControlLeft'] || keys['ControlRight'] || state.brake) state.targetSpeed = state.minSpeed;
  else state.targetSpeed = 90;
  state.speed += (state.targetSpeed - state.speed) * Math.min(1, dt * 2);

  // Steering rates
  const yawRate = -steerX * 1.1;      // rad/s
  const pitchRate = steerY * 0.9;     // rad/s
  state.yaw += yawRate * dt;
  state.pitch = clamp(state.pitch + pitchRate * dt, -0.9, 0.9);
  // auto-level pitch gently when no input
  if (Math.abs(steerY) < 0.05) state.pitch *= (1 - Math.min(1, dt * 0.6));

  // Visual bank follows steer
  const targetRoll = -steerX * 0.55;
  state.roll += (targetRoll - state.roll) * Math.min(1, dt * 4);

  // Forward vector from yaw/pitch
  FORWARD.set(
    -Math.sin(state.yaw) * Math.cos(state.pitch),
    Math.sin(state.pitch),
    -Math.cos(state.yaw) * Math.cos(state.pitch)
  ).normalize();

  state.pos.addScaledVector(FORWARD, state.speed * dt);

  // Keep within world bounds (soft wrap not needed; clamp)
  const lim = WORLD.half - 40;
  state.pos.x = clamp(state.pos.x, -lim, lim);
  state.pos.z = clamp(state.pos.z, -lim, lim);

  // Terrain collision: stay above ground + water
  const gh = Math.max(terrainHeight(state.pos.x, state.pos.z, state.seed), WORLD.waterLevel);
  const minAlt = gh + 6;
  if (state.pos.y < minAlt) {
    state.pos.y = minAlt;
    if (state.pitch < 0) state.pitch = 0;
  }
  // Ceiling
  if (state.pos.y > 700) state.pos.y = 700;

  // Camera chase
  updateCamera(dt);
}

function updateCamera(dt) {
  const back = 26, up = 9;
  _v.copy(FORWARD).multiplyScalar(-back);
  const camTarget = _v.clone().add(state.pos);
  camTarget.y += up;
  // smooth
  camera.position.lerp(camTarget, Math.min(1, dt * 6));
  const look = state.pos.clone().addScaledVector(FORWARD, 40);
  camera.lookAt(look);
  camera.rotation.z += state.roll * 0.35; // bank feel
}

function checkLandmarks() {
  for (const lm of scenery.landmarks) {
    if (lm.collected) continue;
    const d = lm.pos.distanceTo(state.pos);
    if (d < 26) {
      lm.collected = true;
      state.collected++;
      if (lm.marker) lm.marker.visible = false;
      flashMsg(lm.kind === 'float' ? 'Sky-isle attuned!' : lm.kind === 'tower' ? 'Spire attuned!' : 'Elder-tree attuned!');
      ping();
      updateHud();
      if (state.collected >= state.total) {
        state.finished = true;
        flashMsg('All landmarks attuned — the sky is yours!', 4000);
      }
    }
  }
}

let msgTimer = 0;
function flashMsg(text, ms = 1800) {
  msgEl.textContent = text;
  msgEl.classList.add('show');
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => msgEl.classList.remove('show'), ms);
}

function updateHud(force) {
  progressEl.textContent = state.collected + ' / ' + state.total;
  speedEl.textContent = Math.round(state.speed);
  altEl.textContent = Math.round(state.pos.y - WORLD.waterLevel);
  // compass: point to nearest uncollected landmark
  let best = null, bd = 1e9;
  for (const lm of scenery.landmarks) {
    if (lm.collected) continue;
    const d = lm.pos.distanceTo(state.pos);
    if (d < bd) { bd = d; best = lm; }
  }
  if (best && hudEls.compass) {
    _v.copy(best.pos).sub(state.pos);
    const angle = Math.atan2(_v.x, -_v.z) - state.yaw;
    hudEls.compass.style.transform = 'rotate(' + (angle * 180 / Math.PI) + 'deg)';
  }
}

function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
  lastT = t;

  if (state.started && !state.finished) {
    updateFlight(dt);
    checkLandmarks();
  } else if (!state.started) {
    // idle drift for attract mode
    state.yaw += dt * 0.05;
    updateCamera(dt);
  }

  terrain.update(state.pos.x, state.pos.z);
  scenery.update(state.pos.x, state.pos.z);
  scenery.animate(t / 1000);
  animateMarkers(t / 1000);
  if (sky) sky.position.copy(camera.position);
  if (water) water.position.x = Math.round(state.pos.x / 100) * 100, water.position.z = Math.round(state.pos.z / 100) * 100;

  updateHud();
  renderer.render(scene, camera);

  // Adaptive resolution: if frames are consistently slow, lower pixel ratio.
  frameAccum += dt; frameCount++;
  if (frameCount >= 90) {
    const avg = frameAccum / frameCount;
    frameAccum = 0; frameCount = 0;
    const pr = renderer.getPixelRatio();
    if (avg > 1 / 24 && pr > 0.5) renderer.setPixelRatio(Math.max(0.5, pr - 0.25));
    else if (avg < 1 / 50 && pr < basePixelRatio) renderer.setPixelRatio(Math.min(basePixelRatio, pr + 0.25));
  }
}

function animateMarkers(time) {
  const cx = camera.position.x, cz = camera.position.z;
  for (const lm of scenery.landmarks) {
    if (lm.collected || !lm.marker) continue;
    // Cull markers far from the player to keep draw calls low.
    const dx = lm.pos.x - cx, dz = lm.pos.z - cz;
    lm.marker.visible = dx * dx + dz * dz < markerCullRadius * markerCullRadius;
    if (!lm.marker.visible) continue;
    lm.marker.position.y = lm.pos.y + Math.sin(time * 1.5 + lm.pos.x) * 2;
    if (lm.ring) lm.ring.rotation.z = time * 0.8;
    const s = 1 + Math.sin(time * 3 + lm.pos.z) * 0.08;
    lm.marker.scale.setScalar(s);
  }
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

// ---- Tiny audio ----
function initAudio() {
  if (audioCtx) return;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) { audioCtx = null; }
}
function ping() {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = 'sine'; o.frequency.value = 880;
  g.gain.setValueAtTime(0.12, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
  o.connect(g); g.connect(audioCtx.destination);
  o.start(); o.stop(audioCtx.currentTime + 0.4);
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', init);
  // Test hook (only with ?test=1): allows automated checks to teleport the craft.
  if (new URLSearchParams(location.search).has('test')) {
    window.__skyward = {
      state,
      renderer: () => renderer,
      scene: () => scene,
      teleportToLandmark(i = 0) {
        const lm = scenery.landmarks[i];
        if (!lm) return false;
        state.pos.copy(lm.pos);
        state.pos.y += 4;
        return true;
      },
      landmarkCount() { return scenery.landmarks.length; },
    };
  }
}
