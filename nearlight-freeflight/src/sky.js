import { glow, mix, rgba } from './color.js';

// Procedural skies. Each destination gets a nebula, a star field and a
// lit world rendered once into an offscreen canvas, then composed every
// frame with a little motion and a pulse on the beat.

export const WORLDS = [
  { name: 'Amberlight', kind: 'gas', ink: '#0c0710', accent: '#ffb35c', second: '#ff6f91', nebula: ['#ff9a4d', '#d94f7a', '#6a2c8a'] },
  { name: 'Glasswing', kind: 'ice', ink: '#050a18', accent: '#8fe3ff', second: '#b9a6ff', nebula: ['#4fc8ff', '#8f7bff', '#1c3f86'] },
  { name: 'Tidewell', kind: 'ocean', ink: '#03101a', accent: '#4ff0d8', second: '#5aa8ff', nebula: ['#29c7b8', '#2a6fff', '#0f3b5e'] },
  { name: 'Forgeheart', kind: 'star', ink: '#120509', accent: '#ff8a4c', second: '#ff4f7b', nebula: ['#ff7a3d', '#ff3d7a', '#5a1530'] },
  { name: 'Event Rim', kind: 'hole', ink: '#07051a', accent: '#c3a6ff', second: '#ff9ad5', nebula: ['#9a6bff', '#ff8fd0', '#221a66'] },
  { name: 'Coralie', kind: 'twins', ink: '#140616', accent: '#ff98b3', second: '#ffcc75', nebula: ['#ff515e', '#e457b7', '#6134ad'], tilt: -0.75 },
  { name: 'Viridian', kind: 'rings', ink: '#04140f', accent: '#a7f987', second: '#5bf3ce', nebula: ['#68df7e', '#00b2a1', '#1d5089'], tilt: 0.43 },
  { name: 'Iris Veil', kind: 'rift', ink: '#10071d', accent: '#e5a0ff', second: '#8395ff', nebula: ['#bb4df8', '#494cf2', '#85275c'], tilt: -0.74 },
  { name: 'Bluebell', kind: 'twins', ink: '#070a23', accent: '#7fcfff', second: '#c39aff', nebula: ['#2185ff', '#6f4aca', '#a34097'], tilt: -0.48 },
  { name: 'Citrine', kind: 'rift', ink: '#150907', accent: '#ffda70', second: '#ff734d', nebula: ['#f4af31', '#f35a31', '#6b152a'], tilt: 0.28 },
  { name: 'Meridian', kind: 'rings', ink: '#050d19', accent: '#61f6d2', second: '#b188ff', nebula: ['#28b6a8', '#5a44df', '#473280'], tilt: -0.96 },
];

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = x => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

function random(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(seed) {
  const r = random(seed);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  const perm = new Uint16Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const val = Float32Array.from({ length: 256 }, () => r() * 2 - 1);
  const f = t => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  function n3(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const X = xi & 255, Y = yi & 255, Z = zi & 255;
    const u = f(x - xi), v = f(y - yi), w = f(z - zi);
    const h = (a, b, c) => val[perm[perm[perm[a] + b] + c]];
    return lerp(
      lerp(lerp(h(X, Y, Z), h(X + 1, Y, Z), u), lerp(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v),
      lerp(lerp(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), lerp(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v),
      w,
    );
  }
  function fbm(x, y, z, octaves = 4) {
    let sum = 0, amp = 0.5, freq = 1;
    for (let i = 0; i < octaves; i++) { sum += amp * n3(x * freq, y * freq, z * freq); freq *= 2.03; amp *= 0.5; }
    return sum;
  }
  return { n3, fbm };
}

const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
function ramp(stops) {
  const cols = stops.map(hex);
  return t => {
    t = clamp(t) * (cols.length - 1);
    const i = Math.min(cols.length - 2, Math.floor(t)), k = t - i;
    return [0, 1, 2].map(c => cols[i][c] + (cols[i + 1][c] - cols[i][c]) * k);
  };
}

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// ------------------------------------------------------------- spheres --

const LIGHT = (() => { const v = [-0.62, -0.42, 0.66]; const m = Math.hypot(...v); return v.map(x => x / m); })();

function sphere(size, shade) {
  const c = canvasOf(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const d = img.data;
  const R = size / 2 - 1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x + 0.5 - size / 2) / R, ny = (y + 0.5 - size / 2) / R;
      const r2 = nx * nx + ny * ny;
      if (r2 >= 1) continue;
      const nz = Math.sqrt(1 - r2);
      const [r, gr, b, a = 1] = shade(nx, ny, nz);
      const o = (y * size + x) * 4;
      d[o] = r; d[o + 1] = gr; d[o + 2] = b;
      d[o + 3] = 255 * a * clamp((1 - Math.sqrt(r2)) * R);
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

function lit(nx, ny, nz, soft = 0.2) {
  const dot = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
  return smooth(-soft, 0.9, dot);
}

function shade(color, light, rim, rimColor, ambient = 0.035) {
  const k = ambient + (1 - ambient) * light;
  return color.map((c, i) => Math.min(255, c * k + rimColor[i] * rim));
}

const GAS = ramp(['#fff0cf', '#ffc27a', '#ee8a45', '#c45a35', '#7e3330']);
const ICE = ramp(['#ffffff', '#dff2ff', '#b3dbf6', '#86b8e6', '#5c8ccc']);
const DEEP = ramp(['#04203f', '#0a4f86', '#1883b8']);
const LAND = ramp(['#1f7a63', '#5aa36f', '#d4c38c']);
const SUN = ramp(['#5c0d06', '#c43414', '#ff7a2e', '#ffc46a', '#fff4da']);

function gasGiant(size, noise) {
  const tilt = 0.38, ct = Math.cos(tilt), st = Math.sin(tilt);
  const rim = hex('#ffb066');
  return sphere(size, (x, y, z) => {
    const bx = x * ct - y * st, by = x * st + y * ct;
    const n = noise.fbm(bx * 1.7 + 7, by * 6, z * 1.7, 5);
    const band = Math.sin(by * 12 + n * 3.4) * 0.5 + 0.5;
    const fine = Math.sin(by * 33 + n * 6) * 0.5 + 0.5;
    let col = GAS(band * 0.72 + fine * 0.2 + n * 0.25);
    const dx = bx - 0.3, dy = (by - 0.3) * 2.3;
    const storm = Math.exp(-(dx * dx + dy * dy) * 26);
    col = col.map((c, i) => c + ([255, 236, 205][i] - c) * storm * 0.75);
    const light = lit(x, y, z, 0.16);
    return shade(col, light, (1 - z) ** 3 * (0.55 * light + 0.12), rim);
  });
}

function icePlanet(size, noise, tilt = -0.32, colors = ICE, edge = '#a6ecff') {
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const rim = hex(edge);
  return sphere(size, (x, y, z) => {
    const bx = x * ct - y * st, by = x * st + y * ct;
    const n = noise.fbm(bx * 2 + 3, by * 7, z * 2, 4);
    const band = Math.sin(by * 9 + n * 2.2) * 0.5 + 0.5;
    let col = colors(0.25 + band * 0.45 + n * 0.3);
    const pole = smooth(0.72, 0.92, Math.abs(by));
    col = col.map(c => c + (250 - c) * pole * 0.8);
    const light = lit(x, y, z, 0.2);
    return shade(col, light, (1 - z) ** 2.6 * (0.7 * light + 0.2), rim, 0.05);
  });
}

function oceanPlanet(size, noise) {
  const rim = hex('#76ecff');
  const half = [LIGHT[0], LIGHT[1], LIGHT[2] + 1];
  const hm = Math.hypot(...half);
  return sphere(size, (x, y, z) => {
    const c = noise.fbm(x * 2.3 + 3, y * 2.3, z * 2.3, 5);
    const land = smooth(0.1, 0.14, c);
    const sea = DEEP(clamp((c + 0.45) * 1.4));
    const ground = LAND(clamp((c - 0.12) * 3.5));
    let col = sea.map((s, i) => s + (ground[i] - s) * land);
    const swirl = noise.fbm(x * 3 + 11 + c, y * 5, z * 3, 5);
    const cloud = smooth(0.02, 0.32, swirl);
    col = col.map(v => v + (245 - v) * cloud * 0.88);
    const light = lit(x, y, z, 0.14);
    const spec = Math.max(0, (x * half[0] + y * half[1] + z * half[2]) / hm) ** 70 * (1 - land) * (1 - cloud);
    const out = shade(col, light, (1 - z) ** 2.4 * (0.75 * light + 0.15), rim);
    return out.map(v => Math.min(255, v + spec * 220));
  });
}

function starSurface(size, noise, colors = SUN) {
  return sphere(size, (x, y, z) => {
    const g = noise.fbm(x * 10, y * 10, z * 10, 4);
    const g2 = noise.fbm(x * 2.6 + 5, y * 2.6, z * 2.6, 3);
    const limb = 0.3 + 0.7 * z ** 0.5;
    return colors(clamp(limb * (0.8 + 0.32 * g + 0.2 * g2)));
  });
}

// Narrow luminous fault lines carry the colour around to the night side.
function riftPlanet(size, noise, world) {
  const rim = hex(world.accent);
  const rock = ramp([world.ink, world.nebula[2], world.second, world.accent]);
  const fire = ramp([world.ink, world.second, world.accent, '#fff8df']);
  return sphere(size, (x, y, z) => {
    const n = noise.fbm(x * 3, y * 3, z * 3, 5);
    const fault = noise.fbm(x * 4 + n, y * 4 + n, z * 4 + 8, 5);
    const seam = Math.abs(y - world.tilt * x + n * 0.9);
    const hot = Math.exp(-seam * 7) + (0.25 + n) * Math.exp(-Math.abs(fault) * 55);
    const crust = shade(rock(0.42 + fault), lit(x, y, z), (1 - z) ** 3 * 0.65, rim);
    const lava = fire(hot);
    return crust.map((c, i) => c + lava[i] * clamp(hot * 5));
  });
}

// ----------------------------------------------------- composed worlds --

function buildWorld(index, base) {
  const world = WORLDS[index];
  const noise = valueNoise(101 + index * 31);
  const size = Math.round(base);
  const S = Math.round(size * 2.6);
  const canvas = canvasOf(S, S);
  const g = canvas.getContext('2d');
  const cx = S / 2, cy = S / 2, R = size / 2;
  const halo = (radius, color, alpha) => {
    const gr = g.createRadialGradient(cx, cy, R * 0.8, cx, cy, radius);
    gr.addColorStop(0, rgba(color, alpha));
    gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
  };
  const rings = (front, inner, outer, squash, tiltAngle, colors) => {
    g.save();
    g.translate(cx, cy);
    g.rotate(tiltAngle);
    g.beginPath();
    if (front) g.rect(-S, 0, S * 2, S); else g.rect(-S, -S, S * 2, S);
    g.clip();
    g.scale(1, squash);
    const r = random(7 + index);
    for (let k = 0; k < 90; k++) {
      const u = k / 90;
      const rad = R * (inner + (outer - inner) * u);
      const gap = Math.abs(u - 0.62) < 0.035 ? 0.1 : 1;
      g.strokeStyle = rgba(colors[Math.floor(r() * colors.length)], (0.12 + r() * 0.3) * gap * (1 - u * 0.4));
      g.lineWidth = (R * (outer - inner)) / 90 + 0.6;
      g.beginPath();
      g.arc(0, 0, rad, 0, TAU);
      g.stroke();
    }
    g.restore();
  };
  if (world.kind === 'twins') {
    // Two suns, two voices. The smaller star crosses the nearer limb.
    const sun = (offset, radius, color) => {
      const x = cx + R * offset * Math.cos(world.tilt), y = cy + R * offset * Math.sin(world.tilt);
      const r = R * radius;
      const colors = ramp([world.ink, mix(color, world.ink, 0.45), color, mix(color, '#ffffff', 0.33), '#fffdf8']);
      g.drawImage(glow(color, 256), x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
      g.drawImage(starSurface(Math.round(r * 2), noise, colors), x - r, y - r, r * 2, r * 2);
    };
    halo(R * 2, world.accent, 0.36);
    sun(-0.4, 0.77, world.accent);
    sun(0.76, 0.49, world.second);
  } else if (world.kind === 'rings') {
    const colors = [world.accent, world.second, '#ddfaff'];
    const surface = ramp(['#f3ffff', world.accent, world.second, world.nebula[2], world.ink]);
    halo(R * 1.65, world.accent, 0.36);
    rings(false, 1.28, 2.36, 0.22, world.tilt, colors);
    g.drawImage(icePlanet(size, noise, world.tilt, surface, world.accent), cx - R, cy - R);
    rings(true, 1.28, 2.36, 0.22, world.tilt, colors);
  } else if (world.kind === 'rift') {
    halo(R * 1.7, world.second, 0.45);
    g.drawImage(riftPlanet(size, noise, world), cx - R, cy - R);
  } else if (world.kind === 'gas') {
    halo(R * 1.55, '#ff9a4d', 0.35);
    g.drawImage(gasGiant(size, noise), cx - R, cy - R);
  } else if (world.kind === 'ice') {
    halo(R * 1.5, '#6fd3ff', 0.32);
    rings(false, 1.35, 2.25, 0.26, -0.32, ['#d9f4ff', '#a9d8ff', '#c9c2ff', '#ffffff']);
    g.drawImage(icePlanet(size, noise), cx - R, cy - R);
    rings(true, 1.35, 2.25, 0.26, -0.32, ['#d9f4ff', '#a9d8ff', '#c9c2ff', '#ffffff']);
  } else if (world.kind === 'ocean') {
    halo(R * 1.45, '#3fe6ff', 0.4);
    g.drawImage(oceanPlanet(size, noise), cx - R, cy - R);
  } else if (world.kind === 'star') {
    halo(R * 2.4, '#ff5a2a', 0.55);
    halo(R * 1.45, '#ffb35a', 0.7);
    g.drawImage(starSurface(size, noise), cx - R, cy - R);
    // Prominences on the limb: loops of many faint filaments, hot at the
    // foot and cooling to red at the top.
    g.globalCompositeOperation = 'lighter';
    const r = random(5);
    for (let k = 0; k < 6; k++) {
      const a = r() * TAU, span = 0.1 + r() * 0.16, lift = R * (0.05 + r() * 0.14);
      const foot = (angle, rad) => [cx + Math.cos(angle) * rad, cy + Math.sin(angle) * rad];
      const mid = a + span / 2;
      const top = foot(mid, R + lift * 2);
      const haze = g.createRadialGradient(...top, 0, ...top, lift * 1.6);
      haze.addColorStop(0, rgba('#ff7a3a', 0.16));
      haze.addColorStop(1, rgba('#ff7a3a', 0));
      g.fillStyle = haze;
      g.fillRect(top[0] - lift * 1.6, top[1] - lift * 1.6, lift * 3.2, lift * 3.2);
      for (let strand = 0; strand < 18; strand++) {
        const a0 = a + (r() - 0.5) * 0.035, a1 = a + span + (r() - 0.5) * 0.035;
        const m = mid + (r() - 0.5) * 0.05;
        const c = foot(m, R + lift * (1.5 + r() * 1.1));
        const p0 = foot(a0, R * 0.985), p1 = foot(a1, R * 0.985);
        const grad = g.createLinearGradient(cx + Math.cos(mid) * R, cy + Math.sin(mid) * R, ...c);
        const alpha = 0.04 + r() * 0.08;
        grad.addColorStop(0, rgba('#ffd08a', alpha * 1.6));
        grad.addColorStop(1, rgba('#ff5a2a', alpha));
        g.strokeStyle = grad;
        g.lineWidth = R * (0.003 + r() * 0.01);
        g.beginPath();
        g.moveTo(...p0);
        g.quadraticCurveTo(...c, ...p1);
        g.stroke();
      }
    }
    g.globalCompositeOperation = 'source-over';
  } else {
    // Event Rim: shadow, lensed light and a tilted accretion disc.
    halo(R * 2.6, '#7a4dff', 0.4);
    halo(R * 1.6, '#ff8fd0', 0.3);
    const shadow = R * 0.42;
    const disc = front => {
      g.save();
      g.translate(cx, cy);
      g.rotate(-0.12);
      g.beginPath();
      if (front) g.rect(-S, 0, S * 2, S); else g.rect(-S, -S, S * 2, S);
      g.clip();
      g.scale(1, 0.2);
      const r = random(17);
      g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 120; k++) {
        const u = k / 120;
        const rad = shadow * (1.5 + u * 3.4);
        const heat = 1 - u;
        const color = heat > 0.7 ? '#fff6ff' : heat > 0.4 ? '#ffb0e0' : '#9b7bff';
        const grad = g.createLinearGradient(-rad, 0, rad, 0);
        const a = (0.05 + r() * 0.1) * (0.4 + heat);
        grad.addColorStop(0, rgba(color, a * 1.9));
        grad.addColorStop(0.5, rgba(color, a));
        grad.addColorStop(1, rgba(color, a * 0.35));
        g.strokeStyle = grad;
        g.lineWidth = shadow * 0.05 + r() * shadow * 0.04;
        g.beginPath(); g.arc(0, 0, rad, 0, TAU); g.stroke();
      }
      g.restore();
      g.globalCompositeOperation = 'source-over';
    };
    disc(false);
    // Light from the far side of the disc bent over the shadow.
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 26; k++) {
      const rad = shadow * (1.04 + k * 0.022);
      g.strokeStyle = rgba(k < 4 ? '#ffffff' : '#ffb7e6', (0.5 - k * 0.018) * 0.7);
      g.lineWidth = shadow * 0.025;
      g.beginPath(); g.arc(cx, cy, rad, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
      g.strokeStyle = rgba('#c9a8ff', (0.25 - k * 0.009) * 0.6);
      g.beginPath(); g.arc(cx, cy, rad * 0.98, Math.PI * 0.08, Math.PI * 0.92); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000000';
    g.beginPath(); g.arc(cx, cy, shadow, 0, TAU); g.fill();
    g.strokeStyle = rgba('#ffffff', 0.85);
    g.lineWidth = Math.max(1, shadow * 0.02);
    g.beginPath(); g.arc(cx, cy, shadow * 1.015, 0, TAU); g.stroke();
    disc(true);
  }
  return { canvas, R, S };
}

function buildNebula(index, w, h) {
  const world = WORLDS[index];
  const c = canvasOf(w, h);
  const g = c.getContext('2d');
  const r = random(900 + index * 13);
  g.globalCompositeOperation = 'lighter';
  // A soft band of glowing gas wandering across the frame.
  let x = r() * w * 0.3, y = h * (0.2 + r() * 0.6);
  const angle = (r() - 0.5) * 0.8;
  for (let i = 0; i < 110; i++) {
    x += w * (0.006 + r() * 0.012);
    y += Math.sin(angle + i * 0.08) * h * 0.012 + (r() - 0.5) * h * 0.03;
    if (x > w * 1.1) { x = -w * 0.1; y = h * (0.2 + r() * 0.6); }
    const rad = h * (0.08 + r() * 0.32);
    const color = world.nebula[Math.floor(r() * world.nebula.length)];
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const a = 0.025 + r() * 0.07;
    gr.addColorStop(0, rgba(color, a));
    gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // Dust lanes carve structure into it.
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 46; i++) {
    const px = r() * w, py = r() * h, rad = h * (0.04 + r() * 0.16);
    const gr = g.createRadialGradient(px, py, 0, px, py, rad);
    gr.addColorStop(0, `rgba(0,0,0,${0.15 + r() * 0.35})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) {
    const px = r() * w, py = r() * h, rad = h * (0.01 + r() * 0.03);
    const gr = g.createRadialGradient(px, py, 0, px, py, rad);
    gr.addColorStop(0, rgba(mix(world.nebula[0], '#ffffff', 0.5), 0.25));
    gr.addColorStop(1, rgba(world.nebula[0], 0));
    g.fillStyle = gr;
    g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }
  return c;
}

function buildStars(w, h, ratio) {
  const c = canvasOf(w * ratio, h * ratio);
  const g = c.getContext('2d');
  g.scale(ratio, ratio);
  const r = random(4242);
  const count = Math.round((w * h) / 1700);
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = r() * h;
    const big = r() < 0.04;
    const size = big ? 1.2 + r() * 1.2 : 0.4 + r() * 0.8;
    const tint = r();
    g.fillStyle = tint < 0.15 ? '#ffd9b0' : tint < 0.3 ? '#c4d4ff' : '#ffffff';
    g.globalAlpha = big ? 0.9 : 0.25 + r() * 0.55;
    g.beginPath(); g.arc(x, y, size, 0, TAU); g.fill();
    if (big && r() < 0.5) {
      g.globalAlpha = 0.35;
      g.fillRect(x - size * 4, y - 0.3, size * 8, 0.6);
      g.fillRect(x - 0.3, y - size * 4, 0.6, size * 8);
    }
  }
  return c;
}

export function createSky(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let W = 1, H = 1, ratio = 1;
  let stars = null;
  const worlds = new Map(), nebulae = new Map();
  let shown = 0, previous = null, fadeAt = -1e9;
  const warp = Array.from({ length: 200 }, (_, i) => {
    const r = random(77 + i);
    const a = r() * TAU, d = 0.25 + r() * 1.6;
    return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.7, z: r() * 6 + 0.3, hue: r() };
  });
  let lastWarp = 0, boosted = 0;

  function worldSize() {
    return Math.min(640, Math.round(Math.min(W, H) * 0.72 * Math.min(ratio, 1.5)));
  }

  function world(index) {
    if (!worlds.has(index)) worlds.set(index, buildWorld(index, worldSize()));
    return worlds.get(index);
  }
  function nebula(index) {
    if (!nebulae.has(index)) {
      const w = 560, h = Math.round(560 * Math.max(0.45, Math.min(1.8, H / W)));
      nebulae.set(index, buildNebula(index, w, h));
    }
    return nebulae.get(index);
  }

  function resize(w, h, dpr) {
    const changed = Math.abs(w - W) > 80 || Math.abs(h - H) > 80;
    W = w; H = h;
    ratio = Math.min(dpr || 1, 1.5);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    stars = buildStars(w, h, ratio);
    if (changed) { worlds.clear(); nebulae.clear(); }
  }

  // Warm the caches in idle time so browsing never stalls.
  function prepare(index) {
    world(index);
    nebula(index);
  }

  function select(index) {
    if (index === shown) return;
    previous = shown;
    shown = index;
    fadeAt = performance.now();
  }

  function placement(play, progress) {
    const portrait = H > W * 1.15;
    if (!play) {
      if (!portrait && WORLDS[shown].kind === 'twins') {
        return { x: W * 0.62, y: H * 0.33, R: Math.min(W * 0.23, H * 0.295) };
      }
      return portrait
        ? { x: W * 0.5, y: H * 0.215, R: Math.min(W * 0.31, H * 0.17) }
        : { x: W * 0.7, y: H * 0.42, R: Math.min(W * 0.25, H * 0.33) };
    }
    const horizon = H * (portrait ? 0.23 : 0.2);
    const R = Math.min(W, H) * (portrait ? 0.15 : 0.13) * (1 + 0.55 * progress);
    return { x: W * 0.5, y: horizon - R * 0.12, R };
  }

  function drawWorld(index, place, alpha, time, pulse) {
    const w = world(index);
    const scale = place.R / w.R;
    const size = w.S * scale;
    ctx.globalAlpha = alpha;
    ctx.drawImage(w.canvas, place.x - size / 2, place.y - size / 2, size, size);
    const info = WORLDS[index];
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * (0.14 + 0.3 * pulse);
    const halo = glow(info.accent, 128);
    ctx.drawImage(halo, place.x - place.R * 1.6, place.y - place.R * 1.6, place.R * 3.2, place.R * 3.2);
    if (info.kind === 'gas') {
      // Lantern moons drifting on a tilted orbit.
      for (let k = 0; k < 3; k++) {
        const a = time * (0.05 + k * 0.018) + k * 2.1;
        const orbit = place.R * (1.45 + k * 0.3);
        const mx = place.x + Math.cos(a) * orbit, my = place.y + Math.sin(a) * orbit * 0.28 - Math.cos(a) * orbit * 0.12;
        const behind = Math.sin(a) < 0 && Math.hypot(mx - place.x, my - place.y) < place.R;
        if (behind) continue;
        const mr = place.R * (0.05 - k * 0.008);
        ctx.globalAlpha = alpha * (0.85 + 0.15 * pulse);
        ctx.drawImage(glow('#ffc078', 64), mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#ffe3b8';
        ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
      }
    } else if (info.kind === 'ocean') {
      // A comet trailing across the sky.
      const hx = place.x - place.R * 2.1, hy = place.y - place.R * 1.15;
      const tail = place.R * 2.4;
      const grad = ctx.createLinearGradient(hx, hy, hx - tail, hy - tail * 0.45);
      grad.addColorStop(0, rgba('#e8ffff', 0.7));
      grad.addColorStop(0.2, rgba('#6ff3e0', 0.32));
      grad.addColorStop(1, rgba('#2a6fff', 0));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(hx, hy - place.R * 0.03);
      ctx.lineTo(hx - tail, hy - tail * 0.45 - place.R * 0.22);
      ctx.lineTo(hx - tail * 0.96, hy - tail * 0.45 + place.R * 0.18);
      ctx.lineTo(hx, hy + place.R * 0.03);
      ctx.fill();
      ctx.drawImage(glow('#d8ffff', 64), hx - place.R * 0.16, hy - place.R * 0.16, place.R * 0.32, place.R * 0.32);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  function render({ mode = 'menu', time = 0, pulse = 0, energy = 0.4, progress = 0, blend = 0, speed = 1, reduced = false, boost = false, view = null }) {
    // During play the world sits where the flight line is heading.
    const vx = view?.x ?? 0, vy = view?.y ?? 0;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const info = WORLDS[shown];
    ctx.fillStyle = info.ink;
    ctx.fillRect(0, 0, W, H);
    const k = easeInOut(clamp(blend));
    const fade = clamp((performance.now() - fadeAt) / 650);

    // Nebula with a slow drift.
    const neb = (index, alpha) => {
      const n = nebula(index);
      const cover = Math.max(W / n.width, H / n.height) * (1.12 + 0.08 * k);
      const dx = reduced ? 0 : Math.sin(time * 0.03) * W * 0.015;
      ctx.globalAlpha = alpha * (0.85 - 0.25 * k + 0.12 * pulse);
      ctx.drawImage(n, (W - n.width * cover) / 2 + dx, (H - n.height * cover) / 2, n.width * cover, n.height * cover);
    };
    if (previous !== null && fade < 1) neb(previous, 1 - fade);
    neb(shown, fade);
    ctx.globalAlpha = 0.55 + 0.25 * pulse;
    ctx.drawImage(stars, 0, 0, W, H);
    ctx.globalAlpha = 1;

    const menuPlace = placement(false, 0), playPlace = placement(true, progress);
    const place = {
      x: menuPlace.x + (playPlace.x + vx - menuPlace.x) * k,
      y: menuPlace.y + (playPlace.y + vy - menuPlace.y) * k,
      R: menuPlace.R + (playPlace.R - menuPlace.R) * k,
    };
    const bob = reduced ? 0 : Math.sin(time * 0.25) * H * 0.004 * (1 - k);
    if (previous !== null && fade < 1) drawWorld(previous, { ...place, y: place.y + bob }, 1 - fade, time, pulse);
    drawWorld(shown, { ...place, y: place.y + bob }, fade, time, pulse);

    if (mode === 'play' && k > 0) {
      // Darken toward the road, and streak stars past the camera.
      const shade = ctx.createLinearGradient(0, 0, 0, H);
      shade.addColorStop(0, 'rgba(2,3,10,0)');
      shade.addColorStop(0.35, `rgba(2,3,10,${0.25 * k})`);
      shade.addColorStop(1, `rgba(2,3,10,${0.7 * k})`);
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, W, H);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastWarp) / 1000);
      lastWarp = now;
      // A boost pushes the jump harder: faster, longer, golden streaks.
      boosted += ((boost ? 1 : 0) - boosted) * Math.min(1, dt * (boost ? 4 : 1.5));
      if (!reduced) {
        const portrait = H > W * 1.15;
        const fx = W * 0.5 + vx, fy = H * (portrait ? 0.23 : 0.2) + vy, f = Math.min(W, H) * 0.5;
        const v = (0.8 + 2.2 * energy) * speed * (1 + 0.6 * pulse) * (1 + 1.3 * boosted);
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (const s of warp) {
          const z0 = s.z;
          s.z -= v * dt;
          if (s.z < 0.25) { s.z += 6; continue; }
          const x0 = fx + (s.x * f) / z0, y0 = fy + (s.y * f) / z0;
          const x1 = fx + (s.x * f) / s.z, y1 = fy + (s.y * f) / s.z;
          const tail = Math.max(1, 0.06 * v * 10);
          const a = clamp((6 - s.z) / 3) * 0.6 * k;
          ctx.strokeStyle = rgba(s.hue < 0.5 ? '#ffffff' : boosted > 0.5 && s.hue > 0.75 ? '#ffd36b' : info.accent, a);
          ctx.lineWidth = Math.min(2.4, 1.1 / s.z);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x1 + (x0 - x1) * tail, y1 + (y0 - y1) * tail);
          ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    // Vignette.
    const v = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.3, W / 2, H * 0.5, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }

  return { resize, render, select, prepare, get shown() { return shown; } };
}
