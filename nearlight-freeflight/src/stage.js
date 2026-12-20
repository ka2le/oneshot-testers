import { LANES, mix, rgba, glow } from './color.js';

// The highway is a real perspective projection. The camera sits one unit
// above a flat road and looks along it; the strike line lies one unit ahead.
// Notes travel at one constant world speed, so their screen motion, size and
// spacing all follow from depth alone, exactly like the beat lines beneath
// them. A note one beat away always sits on the next beat line.
//
// The fiction: you surf light-speed travel on the rhythm. The lane lines are
// streams of stretched starlight flowing at note speed, loose starlight rushes
// past, and the ship below the line surfs from lane to lane with the tune.

const Z_STRIKE = 1;
const Z_SPAWN = 4.4;
const Z_FADE = 5.2;
const Z_ROAD = 15;
const Z_STARS = 7.5;
const Z_NEAR = 0.58;
const NOTE_DEPTH = 0.066;
const NOTE_HEIGHT = 0.036;
const GOLD_HEIGHT = 0.06;
const NOTE_HALF = 0.4;
const TRAIL = 0.34;
const GOLD = '#ffd36b';
const WHITE_GOLD = '#fff3d1';
const STARLIGHT = '#cfdcff';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => 1 - (1 - clamp(x)) ** 3;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const fract = x => x - Math.floor(x);
const wrap = (x, period) => ((x % period) + period) % period;
// Stable pseudo-random numbers, so the starlight needs no per-frame state.
const hash = (a, b) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);

export function createStage(canvas) {
  const main = canvas.getContext('2d');
  let ctx = main;
  let W = 1, H = 1, ratio = 1;
  let G = null;
  let palette = null, golden = null;
  let bursts = [], sparks = [], pulses = [], fizzles = [], labels = [];
  let lastCombo = 0, surgeAt = -1e9;
  let boostAt = -1e9, boostLevel = 0;
  const ship = { x: 0, v: 0, kick: 0, knockAt: -1e9, knockDir: 1, spray: 0 };

  function resize(w, h, dpr) {
    W = w; H = h;
    ratio = Math.min(dpr || 1, 2);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    G = null;
  }

  function geometry(lanes) {
    if (G && G.lanes === lanes) return G;
    const portrait = H > W * 1.15;
    const horizon = H * (portrait ? 0.23 : 0.2);
    const strike = H * (portrait ? 0.75 : 0.76);
    const K = strike - horizon;
    // Lanes grow with the screen height so the road keeps its shape on big displays.
    const lane = portrait ? 220 : clamp(H * 0.165, 96, 200);
    const track = Math.min(W * (portrait ? 0.98 : 0.9), lanes * lane, portrait ? 9999 : Math.max(780, H * 0.82));
    const L = track / lanes;
    // The ship rides the road below the pads, as large as the space allows.
    const shipScale = Math.min(H * 0.23, W * 0.36) / 128;
    const pads = strike + K * (1 / (Z_STRIKE - 0.05) - 1);
    const shipY = Math.min(H - 36 * shipScale, Math.max(strike + (H - strike) * 0.62, pads + 70 * shipScale));
    const shipZ = K / (shipY - horizon);
    G = {
      lanes, portrait, horizon, strike, K, L, cx: W / 2, half: lanes / 2, unit: clamp(L / 118, 0.6, 1.7),
      shipY, shipZ, shipScale,
      // How far the ship may lean out, in lanes, with its wings still on screen and on the road.
      shipRange: Math.min(lanes / 2 - 0.3, Math.max(0.3, ((W / 2 - 66 * shipScale - 6) * shipZ) / L)),
    };
    const colors = LANES[lanes] ?? LANES[4];
    palette = colors.map(c => ({
      base: c, light: mix(c, '#ffffff', 0.5), dark: mix(c, '#05060f', 0.42), deep: mix(c, '#05060f', 0.68),
      glow: glow(c), soft: rgba(c, 0.5),
    }));
    // Golden notes share one colour in every lane, so a run reads at a glance.
    golden = colors.map(() => ({ base: '#f2a41a', light: '#ffe27a', dark: '#7a4806', glow: glow(GOLD) }));
    return G;
  }

  // ------------------------------------------------------- the flight line --
  //
  // There is no road. You fly a line through open space that drifts and
  // swoops in long, slow waves. The line is fixed in the world, so a note
  // rides the same bend all the way in, at the same constant speed, and
  // every bend straightens out by the time it reaches the strike line: the
  // pads never move, only the space ahead of them does. Beyond the notes the
  // line runs straight, so the far end points where you are heading, and the
  // sky's vanishing point follows it. The camera banks into the turns.
  const flight = { amp: 0, roll: 0, d: 0, seed: 0, x: [], y: [], vx: 0, vy: 0 };
  // [amplitude, wavelength, phase] in lanes (x) and road heights (y), along
  // the world distance in strike-line units. Long waves only: a bend takes
  // several beats to pass, so the space breathes rather than wiggles.
  const WAVES_X = [[1.25, 14.5, 0], [0.5, 7.6, 1.7]];
  const WAVES_Y = [[0.26, 11.5, 0.9], [0.08, 6.3, 2.6]];
  const Z_STRAIGHT = Z_FADE;

  function prepareFlight(waves, seed) {
    const b = flight.d + Z_STRIKE;
    return waves.map(([a, length, phase]) => {
      const k = (Math.PI * 2) / length, p = phase + seed * 2.39;
      const s0 = Math.sin(k * b + p), c0 = Math.cos(k * b + p);
      const cs = Math.cos(k * (b + Z_STRAIGHT - Z_STRIKE) + p), ss = Math.sin(k * (b + Z_STRAIGHT - Z_STRIKE) + p);
      return { a, k, p, b, s0, c0, cs, ss };
    });
  }
  // Offset of the line at depth Z from the straight path through the pads.
  function bend(waves, Z) {
    let o = 0;
    if (Z <= Z_STRAIGHT) {
      for (const w of waves) o += w.a * (Math.sin(w.k * (w.b + Z - Z_STRIKE) + w.p) - w.s0 - w.k * w.c0 * (Z - Z_STRIKE));
    } else {
      for (const w of waves) {
        o += w.a * (w.ss - w.s0 - w.k * w.c0 * (Z_STRAIGHT - Z_STRIKE));
        o += w.a * w.k * (w.cs - w.c0) * (Z - Z_STRAIGHT);
      }
    }
    return o * flight.amp;
  }
  // Where the far end of the line points, in lanes and heights per unit depth.
  const heading = waves => waves.reduce((sum, w) => sum + w.a * w.k * (w.cs - w.c0), 0) * flight.amp;
  const curvature = (waves, Z) => -waves.reduce((sum, w) => sum + w.a * w.k * w.k * Math.sin(w.k * (w.b + Z - Z_STRIKE) + w.p), 0) * flight.amp;

  function fly(s) {
    const dt = Math.min(s.dt, 0.05);
    flight.d = s.t * s.v;
    flight.seed = (s.taps.length % 7) + s.lanes * 0.37;
    // Straight for the count-in, then the space opens up; busier music
    // flies a little freer, and a boost swoops wider.
    const start = smooth(-0.5, 6, s.t);
    const target = s.reduced ? 0.25 * start : (0.78 + 0.4 * s.energy + 0.2 * boostLevel) * start;
    flight.amp += (target - flight.amp) * Math.min(1, dt * 0.6);
    flight.x = prepareFlight(WAVES_X, flight.seed);
    flight.y = prepareFlight(WAVES_Y, flight.seed + 1.3);
    flight.vx = heading(flight.x);
    flight.vy = heading(flight.y);
    // Bank into the bend that is just ahead.
    const bank = clamp(curvature(flight.x, 2.2) * 0.12, -0.08, 0.08) * (s.reduced ? 0.3 : 1);
    flight.roll += (bank - flight.roll) * Math.min(1, dt * 2.5);
  }

  const offX = Z => (flight.x.length ? bend(flight.x, Z) : 0);
  const offY = Z => (flight.y.length ? bend(flight.y, Z) : 0);
  const sx = (X, Z) => G.cx + (G.L * (X + offX(Z))) / Z;
  const sy = (Y, Z) => G.horizon + (G.K * (1 - Y - offY(Z))) / Z;
  const laneX = lane => lane - G.half + 0.5;

  // A line in the world from depth z0 to z1, following the bends.
  function trace(X, Y, z0, z1, steps = 8) {
    ctx.beginPath();
    for (let j = 0; j <= steps; j++) {
      // Spaced for perspective: close together near, wide apart far.
      const Z = z0 * (z1 / z0) ** (j / steps);
      if (j) ctx.lineTo(sx(X, Z), sy(Y, Z)); else ctx.moveTo(sx(X, Z), sy(Y, Z));
    }
  }
  // A flat ring around the flight line at depth Z: radius in lanes.
  function hoop(Z, r, yc) {
    const ry = (r * G.L) / G.K;
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      const px = sx(Math.cos(a) * r, Z), py = sy(yc + Math.sin(a) * ry, Z);
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
  }

  function poly(points) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
  }
  function line(x0, y0, x1, y1) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  function sprite(image, x, y, rx, ry, alpha) {
    if (alpha <= 0.003 || rx < 0.5) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(image, x - rx, y - ry, rx * 2, ry * 2);
  }

  // ------------------------------------------------------------- the road --

  // Parts that never change shape are painted once into offscreen layers.
  function offscreen(x, y, w, h, paint) {
    const image = document.createElement('canvas');
    image.width = Math.max(1, Math.ceil(w * ratio));
    image.height = Math.max(1, Math.ceil(h * ratio));
    ctx = image.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, -x * ratio, -y * ratio);
    paint();
    ctx = main;
    return { image, x, y, w, h };
  }
  // No road surface: the lanes are open space. A lane lights up along its
  // line while its key is held, and a combo milestone or a boost sends a
  // ring of light flying away ahead of you.
  function road(s) {
    const { half, unit } = G;
    ctx.globalCompositeOperation = 'lighter';
    for (let lane = 0; lane < G.lanes; lane++) {
      const held = s.pressed[lane] ? 1 : clamp(1 - (s.now - s.releasedAt[lane]) / 160);
      const a = 0.2 * held + 0.05 * (s.approach[lane] ?? 0);
      if (a < 0.01) continue;
      const X = laneX(lane), zs = [Z_NEAR, 0.75, 1, 1.35, 1.8, 2.3, 2.8];
      ctx.beginPath();
      zs.forEach((Z, j) => (j ? ctx.lineTo : ctx.moveTo).call(ctx, sx(X - 0.48, Z), sy(0, Z)));
      for (let j = zs.length - 1; j >= 0; j--) ctx.lineTo(sx(X + 0.48, zs[j]), sy(0, zs[j]));
      ctx.closePath();
      const g = ctx.createLinearGradient(0, sy(0, 2.8), 0, sy(0, Z_NEAR));
      g.addColorStop(0, rgba(palette[lane].base, 0));
      g.addColorStop(0.62, rgba(palette[lane].base, a));
      g.addColorStop(1, rgba(palette[lane].base, a * 0.3));
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.fill();
    }
    const surge = Math.exp(-(s.now - surgeAt) / 500);
    if (surge > 0.02) {
      const Z = Z_STRIKE + ((s.now - surgeAt) / 1000) * 9;
      if (Z < Z_ROAD) {
        const color = mix(mix(s.accent, WHITE_GOLD, 0.65 * boostLevel), '#ffffff', 0.5);
        hoop(Z, half + 0.9, 0.3);
        ctx.strokeStyle = rgba(color, 0.6 * surge);
        ctx.lineWidth = Math.max(1, (6 * unit) / Z);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // The lane lines are streams of starlight stretched by the speed of travel.
  // Each line glows along its length, bright streaks flow down it at note
  // speed so the notes ride them, and beads of light race past faster still.
  // Loose starlight rushes by on both sides of the road.
  function starlight(s) {
    const { half, unit } = G;
    const travel = s.t * s.v;
    const bead = glow('#ffffff');
    const far = sy(0, Z_ROAD);
    const near = sy(0, Z_NEAR);
    const stretch = 1 + 1.1 * boostLevel;
    const inner = mix(STARLIGHT, WHITE_GOLD, boostLevel);
    const edge = mix(mix(s.accent, '#ffffff', 0.35), WHITE_GOLD, boostLevel);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.globalAlpha = 1;
    for (let i = 0; i <= G.lanes; i++) {
      const X = i - half;
      const g = ctx.createLinearGradient(0, far, 0, near);
      const rim = i === 0 || i === G.lanes;
      const c = rim ? edge : inner, k = rim ? 1.5 : 1;
      g.addColorStop(0, rgba(c, 0));
      g.addColorStop(0.35, rgba(c, (0.08 + 0.05 * boostLevel) * k));
      g.addColorStop(1, rgba(c, (0.28 + 0.1 * boostLevel + 0.1 * s.pulse) * k));
      ctx.strokeStyle = g;
      ctx.lineWidth = Math.max(1, (rim ? 1.8 : 1.3) * unit);
      trace(X, 0, Z_NEAR, Z_ROAD, 14);
      ctx.stroke();
    }
    const span = Z_STARS - Z_NEAR;
    for (let i = 0; i <= G.lanes; i++) {
      const X = i - half;
      const rim = i === 0 || i === G.lanes;
      const color = rim ? edge : inner;
      const count = rim ? 11 : 9;
      for (let k = 0; k < count; k++) {
        const r1 = hash(i + 1, k + 1), r2 = hash(k + 3, i + 7), r3 = hash(i + 11, k + 13);
        const length = (0.3 + 1.1 * r2 * r2) * stretch;
        const period = span + length;
        const head = Z_NEAR + wrap(r1 * period * 3.7 - travel, period);
        if (head > Z_STARS) continue;
        const tail = Math.min(Z_ROAD, head + length);
        const a = (rim ? 0.78 : 0.62) * (0.4 + 0.6 * r3) * clamp((Z_STARS - head) / (span * 0.6))
          * clamp((head - Z_NEAR) / 0.2) * (1 + 0.5 * boostLevel + 0.3 * s.pulse);
        if (a < 0.01) continue;
        const x0 = sx(X, head), y0 = sy(0, head), x1 = sx(X, tail), y1 = sy(0, tail);
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, rgba('#ffffff', Math.min(1, a)));
        g.addColorStop(0.08, rgba(color, Math.min(1, a)));
        g.addColorStop(1, rgba(color, 0));
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(1, ((rim ? 4 : 3.4) * unit) / head);
        trace(X, 0, head, tail, 4);
        ctx.stroke();
        if (r3 > 0.45) sprite(bead, x0, y0, (9 * unit) / head + 1, (9 * unit) / head + 1, a * 0.8);
      }
      // Beads: single points of light that overtake the streaks.
      for (let k = 0; k < 4; k++) {
        const r1 = hash(i + 41, k + 17), r2 = hash(k + 29, i + 53);
        const speed = (1.7 + 0.9 * r2) * (1 + 0.6 * boostLevel);
        const Z = Z_NEAR + wrap(r1 * span * 5.1 - travel * speed, span);
        const a = 0.9 * clamp((Z_STARS - Z) / (span * 0.5)) * clamp((Z - Z_NEAR) / 0.15);
        if (a < 0.02) continue;
        const z2 = Z + 0.16 * speed;
        ctx.strokeStyle = rgba(color, a * 0.7);
        ctx.lineWidth = Math.max(1, (2.2 * unit) / Z);
        line(sx(X, Z), sy(0, Z), sx(X, z2), sy(0, z2));
        sprite(bead, sx(X, Z), sy(0, Z), (6 * unit) / Z + 1, (6 * unit) / Z + 1, a);
      }
    }
    // Loose starlight all around: beside, above and below the lanes, since
    // there is no road under you. The space right above the lanes stays
    // clear so the notes always read.
    const tint = mix(mix(s.accent, '#ffffff', 0.3), GOLD, boostLevel * 0.6);
    const period = Z_ROAD - 0.45;
    for (let k = 0; k < 110; k++) {
      const r1 = hash(k + 101, 7), r2 = hash(k + 211, 3), r3 = hash(k + 307, 5), r4 = hash(k + 401, 11);
      const a0 = r2 * Math.PI * 2;
      const reach = half + 0.4 + r3 * r3 * 6;
      let X = Math.cos(a0) * reach, Y = 0.35 + Math.sin(a0) * reach * (G.L / G.K) * 1.3;
      if (Math.abs(X) < half + 0.3 && Y > -0.25) Y = -0.25 - r3 * 1.6;
      const speed = (1.5 + r4 * 1.8) * (1 + 0.5 * boostLevel);
      const Z = 0.45 + wrap(r1 * period * 5.3 - travel * speed, period);
      const z2 = Z + 0.1 * speed * stretch;
      const a = clamp((Z_ROAD - Z) / 6) * clamp((Z - 0.45) / 0.3) * (0.3 + 0.45 * r1) * (1 + 0.6 * boostLevel);
      if (a < 0.01) continue;
      ctx.strokeStyle = rgba(r4 > 0.7 ? tint : '#e4ecff', a);
      ctx.lineWidth = Math.max(0.7, (2 * unit) / Z);
      line(sx(X, Z), sy(Y, Z), sx(X, z2), sy(Y, z2));
    }
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // The beat rides in with the notes at the same speed: on every beat a row
  // of light beads sits on the lane lines, and every bar is a faint ring of
  // light you fly through. A note one beat away always sits on the next row.
  function beatLines(s) {
    const { half, unit } = G;
    const first = Math.ceil((s.t - 0.25) / s.beat);
    const last = Math.floor((s.t + (Z_ROAD * 0.62 - Z_STRIKE) / s.v) / s.beat);
    const color = mix(s.accent, WHITE_GOLD, 0.6 * boostLevel);
    const light = glow(color);
    const white = glow('#ffffff');
    ctx.globalCompositeOperation = 'lighter';
    for (let k = first; k <= last; k++) {
      const Z = Z_STRIKE + s.v * (k * s.beat - s.t);
      if (Z < Z_NEAR || Z > Z_ROAD) continue;
      const bar = ((k % 4) + 4) % 4 === 0;
      const far = clamp((Z_ROAD * 0.62 - Z) / (Z_ROAD * 0.3));
      // Once past the line a beat has done its job and fades out quickly.
      const near = Z < Z_STRIKE ? clamp((Z - 0.82) / (Z_STRIKE - 0.82)) ** 2 : 1;
      const close = clamp(1 - (Z - Z_STRIKE) / 1.4);
      const a = far * near * (1 + 0.7 * close);
      if (a < 0.01) continue;
      for (let i = 0; i <= G.lanes; i++) {
        const rim = i === 0 || i === G.lanes;
        const x = sx(i - half, Z), y = sy(0, Z);
        const r = ((bar ? 11 : rim ? 8 : 6) * unit) / Z + 1.2;
        sprite(rim || bar ? light : white, x, y, r * 1.6, r, (bar ? 0.85 : rim ? 0.6 : 0.42) * a);
      }
      if (bar) {
        // The ring fades as it closes in, so it never crowds the pads.
        const ringA = a * clamp((Z - 1.25) / 0.9);
        if (ringA > 0.01) {
          hoop(Z, half + 0.75, 0.3);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = rgba(color, 0.1 * ringA);
          ctx.lineWidth = Math.max(2, (10 * unit) / Z);
          ctx.stroke();
          ctx.strokeStyle = rgba(mix(color, '#ffffff', 0.5), 0.3 * ringA);
          ctx.lineWidth = Math.max(1, (2 * unit) / Z);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // After a hit, a soft light runs away up the lane.
  function lanePulses(s) {
    ctx.globalCompositeOperation = 'lighter';
    const end = Z_ROAD * 0.6;
    pulses = pulses.filter(p => {
      const Z = Z_STRIKE + 0.15 + (s.t - p.t) * s.v * 3;
      if (Z > end) return false;
      if (Z < Z_STRIKE) return true;
      const X = laneX(p.lane);
      const fade = (1 - (Z - Z_STRIKE) / (end - Z_STRIKE)) ** 1.5 * p.strength;
      const y0 = sy(0, Z), y1 = sy(0, Z * 1.5);
      const image = p.golden ? glow(GOLD) : palette[p.lane].glow;
      sprite(image, sx(X, Z * 1.2), (y0 + y1) / 2, (G.L * 0.42) / (Z * 1.2), (y0 - y1) / 2 + 2, 0.5 * fade);
      return true;
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function receptors(s) {
    const { unit } = G;
    for (let lane = 0; lane < G.lanes; lane++) {
      const X = laneX(lane), p = palette[lane];
      const z0 = Z_STRIKE - 0.05, z1 = Z_STRIKE + 0.05, w = 0.44;
      const held = s.pressed[lane] ? 1 : clamp(1 - (s.now - s.releasedAt[lane]) / 140);
      const ready = s.approach[lane];
      const pts = [sx(X - w, z0), sy(0, z0), sx(X + w, z0), sy(0, z0), sx(X + w, z1), sy(0, z1), sx(X - w, z1), sy(0, z1)];
      poly(pts);
      ctx.fillStyle = held > 0 ? rgba(p.base, 0.16 + 0.42 * held) : rgba(p.deep, 0.3);
      ctx.fill();
      const lit = Math.max(held, ready, 0.18 * s.pulse);
      ctx.lineWidth = (1.4 + 1.6 * lit) * unit;
      ctx.strokeStyle = rgba(held > 0.5 ? p.light : p.base, 0.42 + 0.58 * lit);
      ctx.stroke();
      if (held > 0 || ready > 0.02) {
        ctx.globalCompositeOperation = 'lighter';
        sprite(p.glow, sx(X, Z_STRIKE), G.strike, G.L * 0.62, G.L * 0.3, 0.22 * ready + 0.5 * held);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  }

  function strikeLine(s) {
    const { half, unit } = G;
    const y = G.strike, x0 = sx(-half - 0.06, Z_STRIKE), x1 = sx(half + 0.06, Z_STRIKE);
    const color = mix(s.accent, WHITE_GOLD, 0.6 * boostLevel);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba(color, 0.18 + 0.5 * s.pulse + 0.15 * boostLevel);
    ctx.lineWidth = (6 + 9 * s.pulse) * unit;
    line(x0, y, x1, y);
    ctx.strokeStyle = rgba('#ffffff', 0.6 + 0.4 * s.pulse);
    ctx.lineWidth = (1.6 + 1.2 * s.pulse) * unit;
    line(x0, y, x1, y);
    ctx.globalCompositeOperation = 'source-over';
    // Small chevrons outside the road point at the line.
    ctx.fillStyle = rgba('#ffffff', 0.7 + 0.3 * s.pulse);
    const tip = Math.min(12 * unit, G.L * 0.12);
    poly([x0 - 4, y, x0 - 4 - tip, y - tip * 0.6, x0 - 4 - tip, y + tip * 0.6]);
    ctx.fill();
    poly([x1 + 4, y, x1 + 4 + tip, y - tip * 0.6, x1 + 4 + tip, y + tip * 0.6]);
    ctx.fill();
  }

  // ------------------------------------------------------------- the notes --

  function slab(X, Z, p, alpha, white = 0, height = NOTE_HEIGHT) {
    const zf = Z - NOTE_DEPTH / 2, zb = Z + NOTE_DEPTH / 2;
    if (zf < 0.35) return;
    const xl = X - NOTE_HALF, xr = X + NOTE_HALF;
    const topY = sy(height, zf), topYb = sy(height, zb), baseY = sy(0, zf);
    ctx.globalAlpha = alpha;
    // The side face that the camera can see, toward the middle of the road.
    const side = xl > 0 ? xl : xr < 0 ? xr : null;
    if (side !== null) {
      poly([sx(side, zb), topYb, sx(side, zf), topY, sx(side, zf), baseY, sx(side, zb), sy(0, zb)]);
      ctx.fillStyle = p.dark;
      ctx.fill();
    }
    poly([sx(xl, zf), topY, sx(xr, zf), topY, sx(xr, zf), baseY, sx(xl, zf), baseY]);
    ctx.fillStyle = white > 0 ? mix(p.base, '#ffffff', white) : p.base;
    ctx.fill();
    poly([sx(xl, zb), topYb, sx(xr, zb), topYb, sx(xr, zf), topY, sx(xl, zf), topY]);
    ctx.fillStyle = white > 0 ? mix(p.light, '#ffffff', 0.4 + white) : p.light;
    ctx.fill();
    // A hot white edge where the note will meet the line.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, (2.4 * G.unit) / Z);
    line(sx(xl + 0.02, zf), topY, sx(xr - 0.02, zf), topY);
    ctx.globalAlpha = 1;
  }

  // A band of light sweeps across the face of a golden note now and then.
  function sheen(X, Z, alpha, phase) {
    const u = fract(phase) * 2.2 - 0.6;
    if (u < -0.2 || u > 1.2) return;
    const zf = Z - NOTE_DEPTH / 2;
    const xl = X - NOTE_HALF, w = NOTE_HALF * 2;
    const a = xl + w * clamp(u), b = xl + w * clamp(u + 0.16), c = xl + w * clamp(u + 0.08), d = xl + w * clamp(u - 0.08);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * 0.7;
    ctx.fillStyle = '#ffffff';
    poly([sx(a, zf), sy(GOLD_HEIGHT, zf), sx(b, zf), sy(GOLD_HEIGHT, zf), sx(c, zf), sy(0, zf), sx(d, zf), sy(0, zf)]);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // An ellipse of light on the road around a note.
  function ring(X, Z, r, color, width) {
    ctx.beginPath();
    for (let k = 0; k <= 28; k++) {
      const a = (k / 28) * Math.PI * 2;
      const z = Z + Math.sin(a) * r * 0.3 * (G.L / G.K) * Z;
      const px = sx(X + Math.cos(a) * r, z), py = sy(0, z);
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, width);
    ctx.stroke();
  }

  // A gem turns above every golden note, with a glint that catches the beat.
  function gem(x, y, r, alpha, spin, glint) {
    if (alpha <= 0.01 || r < 1.5) return;
    const c = Math.cos(spin);
    const w = r * (0.3 + 0.7 * Math.abs(c));
    ctx.globalCompositeOperation = 'lighter';
    sprite(glow(GOLD), x, y, r * 3.4, r * 3.4, alpha * (0.45 + 0.35 * glint));
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha;
    const g = ctx.createLinearGradient(x, y - r * 1.3, x, y + r);
    g.addColorStop(0, '#fffdf0');
    g.addColorStop(0.45, GOLD);
    g.addColorStop(1, '#a8670d');
    ctx.fillStyle = g;
    poly([x, y - r * 1.3, x + w, y - r * 0.1, x, y + r, x - w, y - r * 0.1]);
    ctx.fill();
    // The facet turned toward the light.
    ctx.fillStyle = rgba('#ffffff', 0.55 * Math.max(0, c));
    poly([x, y - r * 1.3, x - w, y - r * 0.1, x, y + r]);
    ctx.fill();
    ctx.fillStyle = rgba('#ffffff', 0.35 * Math.max(0, -c));
    poly([x, y - r * 1.3, x + w, y - r * 0.1, x, y + r]);
    ctx.fill();
    if (glint > 0.05) {
      const k = r * (1 + 1.4 * glint);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * glint;
      ctx.fillStyle = '#ffffff';
      const gx = x - w * 0.35, gy = y - r * 0.55;
      poly([gx, gy - k, gx + k * 0.16, gy - k * 0.16, gx + k, gy, gx + k * 0.16, gy + k * 0.16,
        gx, gy + k, gx - k * 0.16, gy + k * 0.16, gx - k, gy, gx - k * 0.16, gy - k * 0.16]);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  }

  function notes(s) {
    const visible = [];
    const ahead = (Z_FADE - Z_STRIKE) / s.v;
    for (let i = s.first; i < s.taps.length; i++) {
      const tap = s.taps[i];
      if (tap.time - s.t > ahead) break;
      if (tap.result && tap.result !== 'miss') continue;
      const Z = Z_STRIKE + s.v * (tap.time - s.t);
      if (Z < Z_NEAR) continue;
      const run = tap.run === null ? null : s.runs[tap.run];
      visible.push([tap, Z, !!run && !run.broken && !tap.result]);
    }
    const appearOf = Z => clamp((Z_FADE - Z) / (Z_FADE - Z_SPAWN));
    // Light trails and glow pools on the road first, so slabs sit on top.
    ctx.globalCompositeOperation = 'lighter';
    for (const [tap, Z, gold] of visible) {
      if (tap.result) continue;
      const p = gold ? golden[tap.lane] : palette[tap.lane];
      const X = laneX(tap.lane);
      const appear = appearOf(Z);
      const late = Z < Z_STRIKE ? clamp((Z - 0.7) / (Z_STRIKE - 0.7)) : 1;
      const za = Z + NOTE_DEPTH / 2, zb = za + TRAIL * (gold ? 1.4 : 1);
      const trail = ctx.createLinearGradient(0, sy(0, za), 0, sy(0, zb));
      trail.addColorStop(0, rgba(p.base, (gold ? 0.36 : 0.26) * appear * late));
      trail.addColorStop(1, rgba(p.base, 0));
      ctx.globalAlpha = 1;
      ctx.fillStyle = trail;
      poly([sx(X - 0.3, za), sy(0, za), sx(X + 0.3, za), sy(0, za), sx(X + 0.12, zb), sy(0, zb), sx(X - 0.12, zb), sy(0, zb)]);
      ctx.fill();
      const close = clamp(1 - Math.abs(Z - Z_STRIKE) / 0.9);
      sprite(p.glow, sx(X, Z), sy(0, Z), (G.L * (0.62 + 0.2 * close)) / Z, (G.K * 0.06) / Z + 4, (0.5 + 0.35 * close) * appear * late);
    }
    // A golden run is joined by a path of light on the road: the line to surf.
    // It bends the way the ship will, gliding late from one note to the next.
    const runs = new Map();
    for (const [tap, Z, gold] of visible) {
      if (!gold) continue;
      const points = runs.get(tap.run) ?? [];
      const last = points.at(-1);
      if (last && Math.abs(last.time - tap.time) < 1e-6) { last.X = (last.X * last.n + laneX(tap.lane)) / (last.n + 1); last.n++; }
      else points.push({ time: tap.time, X: laneX(tap.lane), Z, n: 1 });
      runs.set(tap.run, points);
    }
    const bead = glow(WHITE_GOLD);
    for (const points of runs.values()) {
      if (points.length < 2) continue;
      const path = [];
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        const steps = Math.max(2, Math.ceil(Math.abs(b.X - a.X) * 6 + (b.Z - a.Z) * 3));
        for (let j = i === 1 ? 0 : 1; j <= steps; j++) {
          const u = j / steps;
          path.push([a.X + (b.X - a.X) * smooth(0.3, 1, u), a.Z + (b.Z - a.Z) * u]);
        }
      }
      for (const [width, color, strength] of [[0.2, GOLD, 0.2], [0.06, GOLD, 0.55], [0.018, WHITE_GOLD, 0.95]]) {
        ctx.beginPath();
        path.forEach(([X, Z], j) => (j ? ctx.lineTo : ctx.moveTo).call(ctx, sx(X - width, Z), sy(0, Z)));
        for (let j = path.length - 1; j >= 0; j--) ctx.lineTo(sx(path[j][0] + width, path[j][1]), sy(0, path[j][1]));
        ctx.closePath();
        const zn = path[0][1], zf = path.at(-1)[1];
        const g = ctx.createLinearGradient(0, sy(0, zn), 0, sy(0, Math.min(Z_FADE, zf)));
        g.addColorStop(0, rgba(color, strength * clamp((zn - 0.75) / 0.25)));
        g.addColorStop(1, rgba(color, strength * 0.35));
        ctx.fillStyle = g;
        ctx.fill();
      }
      // Beads of light run down the path toward the ship.
      for (let j = 0; j < path.length; j += 7) {
        const [X, Z] = path[(j + Math.floor(s.now / 45)) % path.length];
        if (Z < 0.8) continue;
        sprite(bead, sx(X, Z), sy(0, Z), (7 * G.unit) / Z + 1, (7 * G.unit) / Z + 1, 0.7 * appearOf(Z));
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    // Chords are tied together by a thin bar of light.
    for (const [tap, Z] of visible) {
      if (tap.chord === null || tap.result) continue;
      const mate = visible.find(([o]) => o !== tap && o.chord === tap.chord && o.lane > tap.lane && !o.result);
      if (!mate) continue;
      const alpha = appearOf(Z) * 0.75;
      ctx.strokeStyle = rgba('#ffffff', alpha);
      ctx.lineWidth = Math.max(1, (3 * G.unit) / Z);
      const y = sy(NOTE_HEIGHT * 0.5, Z);
      line(sx(laneX(tap.lane) + NOTE_HALF, Z), y, sx(laneX(mate[0].lane) - NOTE_HALF, Z), y);
    }
    // Slabs from far to near.
    for (let i = visible.length - 1; i >= 0; i--) {
      const [tap, Z, gold] = visible[i];
      const X = laneX(tap.lane);
      if (tap.result === 'miss') {
        const age = (s.now - tap.hitAt) / 260;
        if (age < 1) slab(X, Z, { base: '#2a2d3e', light: '#5a5f78', dark: '#1b1d29' }, 0.6 * (1 - age));
        continue;
      }
      const appear = appearOf(Z);
      const late = Z < Z_STRIKE ? clamp((Z - 0.66) / (Z_STRIKE - 0.66)) : 1;
      const near = clamp(1 - Math.abs(Z - Z_STRIKE) / 0.35);
      if (!gold) {
        slab(X, Z, palette[tap.lane], appear * (0.55 + 0.45 * late), near * 0.3);
        continue;
      }
      const glint = Math.exp(-fract((tap.time - s.t) / s.beat) * 5);
      const alpha = appear * (0.55 + 0.45 * late);
      ctx.globalCompositeOperation = 'lighter';
      ring(X, Z, 0.5 + 0.06 * glint, rgba(GOLD, (0.35 + 0.4 * glint) * alpha), (2 * G.unit) / Z);
      ctx.globalCompositeOperation = 'source-over';
      slab(X, Z, golden[tap.lane], alpha, near * 0.3, GOLD_HEIGHT);
      sheen(X, Z, alpha, s.now / 700 + tap.id * 0.37);
      const r = (12 * G.unit) / Z + 1.5;
      gem(sx(X, Z), sy(GOLD_HEIGHT, Z) - r * 1.15, r, appear * late, s.now / 260 + tap.id * 0.7, glint);
    }
  }

  // ------------------------------------------------------- hits and misses --

  function label(lane, grade) {
    labels = labels.filter(l => l.lane !== lane);
    labels.push({ lane, grade, at: performance.now() });
  }

  function spark(props) {
    sparks.push({ y: 0.01, age: 0, white: false, color: null, lane: 0, ...props });
  }

  function hit(lane, grade, t, reduced, gold = false) {
    const strength = grade === 'perfect' ? 1 : grade === 'great' ? 0.78 : 0.55;
    bursts.push({ lane, grade, strength, gold, at: performance.now() });
    pulses.push({ lane, t, strength, golden: gold });
    label(lane, grade);
    if (bursts.length > 24) bursts.shift();
    const count = reduced ? 3 : Math.round(6 + 12 * strength + (gold ? 8 : 0));
    const X = laneX(lane);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      spark({
        lane, x: X + (Math.random() - 0.5) * 0.6, z: Z_STRIKE,
        vx: Math.cos(a) * (0.6 + Math.random() * 1.4), vy: 0.35 + Math.random() * 0.7 * strength,
        vz: 0.2 + Math.random() * 0.9, life: 0.28 + Math.random() * 0.34, white: Math.random() < 0.35,
        color: gold && Math.random() < 0.6 ? GOLD : null,
      });
    }
    // The ship's board throws a spray of light on every hit.
    if (G && !reduced) {
      for (let i = 0; i < 4 + Math.round(4 * strength); i++) {
        const side = i % 2 ? 1 : -1;
        spark({
          x: ship.x + side * 0.35, z: G.shipZ, y: 0.02,
          vx: side * (0.8 + Math.random() * 1.4), vy: 0.2 + Math.random() * 0.5, vz: 0.4 + Math.random() * 0.8,
          life: 0.22 + Math.random() * 0.2, white: Math.random() < 0.5, color: gold ? GOLD : null, lane,
        });
      }
    }
    if (sparks.length > 420) sparks.splice(0, sparks.length - 420);
    ship.kick = Math.max(ship.kick, strength);
  }

  // A missed note gets a quiet label and knocks the ship off its line; a
  // stray press only a dim flicker.
  function miss(lane, quiet = false) {
    fizzles.push({ lane, at: performance.now() });
    if (quiet) return;
    label(lane, 'miss');
    ship.knockAt = performance.now();
    // Thrown outward, unless that would push it off the road: then inward.
    const out = ship.x > 0.15 ? 1 : ship.x < -0.15 ? -1 : Math.random() < 0.5 ? -1 : 1;
    ship.knockDir = G && Math.abs(ship.x) + 1.25 > G.shipRange ? -Math.sign(ship.x || out) : out;
    if (!G) return;
    for (let i = 0; i < 10; i++) {
      spark({
        x: ship.x + (Math.random() - 0.5) * 0.5, z: G.shipZ, y: 0.05,
        vx: ship.knockDir * (0.5 + Math.random() * 1.6), vy: 0.1 + Math.random() * 0.6, vz: Math.random() * 0.6,
        life: 0.3 + Math.random() * 0.3, color: Math.random() < 0.6 ? '#ff6b7f' : '#ffb36b',
      });
    }
  }

  // A boost (or another run cleared during one) calls out and sends a wave.
  function boost(on) {
    if (!on) return;
    boostAt = performance.now();
    surgeAt = boostAt;
  }

  function effects(s) {
    const { unit } = G;
    ctx.globalCompositeOperation = 'lighter';
    bursts = bursts.filter(b => {
      const age = s.now - b.at;
      if (age > 420) return false;
      const p = b.gold ? golden[b.lane] : palette[b.lane];
      const X = laneX(b.lane);
      const x = sx(X, Z_STRIKE), y = G.strike;
      const flash = 1 - ease(age / 220);
      // A short column of light rises from the pad.
      if (age < 240) {
        const k = 1 - age / 240;
        const top = y - G.K * (0.16 + 0.22 * b.strength) * (0.6 + 0.4 * ease(age / 90)) * (b.gold ? 1.3 : 1);
        const half = G.L * 0.4 * (0.7 + 0.3 * k);
        const beam = ctx.createLinearGradient(0, y, 0, top);
        beam.addColorStop(0, rgba(b.grade === 'perfect' ? p.light : p.base, 0.55 * k * b.strength));
        beam.addColorStop(1, rgba(p.base, 0));
        ctx.globalAlpha = 1;
        ctx.fillStyle = beam;
        poly([x - half, y, x + half, y, x + half * 0.55, top, x - half * 0.55, top]);
        ctx.fill();
      }
      sprite(p.glow, x, y, G.L * (0.7 + 0.5 * b.strength) * (1 + age / 300), G.L * 0.36 * (1 + age / 400), flash * (0.5 + 0.5 * b.strength));
      if (b.grade === 'perfect') sprite(glow('#ffffff'), x, y, G.L * 0.5, G.L * 0.18, flash * 0.8);
      // A ring of light spreading over the road around the pad.
      const r = 0.32 + ease(age / 300) * (0.2 + 0.26 * b.strength);
      ctx.beginPath();
      for (let k = 0; k <= 32; k++) {
        const a = (k / 32) * Math.PI * 2;
        const Z = Z_STRIKE + Math.sin(a) * r * 0.38 * (G.L / G.K);
        const px = sx(X + Math.cos(a) * r, Z), py = sy(0, Z);
        if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = rgba(b.grade === 'perfect' ? '#ffffff' : p.light, (1 - age / 420) * 0.55 * b.strength);
      ctx.lineWidth = (0.8 + 2 * (1 - age / 420)) * unit;
      ctx.stroke();
      return true;
    });
    // Sparks are small streaks with real depth.
    ctx.globalAlpha = 1;
    for (const p of sparks) {
      p.age += s.dt;
      const ox = sx(p.x, p.z), oy = sy(p.y, p.z);
      p.vy -= 2.4 * s.dt;
      p.x += p.vx * s.dt; p.y = Math.max(0, p.y + p.vy * s.dt); p.z += p.vz * s.dt;
      const k = 1 - p.age / p.life;
      if (k <= 0 || p.z < 0.4) continue;
      ctx.strokeStyle = rgba(p.color ?? (p.white ? '#ffffff' : palette[p.lane]?.light ?? '#ffffff'), k);
      ctx.lineWidth = Math.max(1, (2.2 * unit) / p.z);
      line(ox, oy, sx(p.x, p.z), sy(p.y, p.z));
    }
    sparks = sparks.filter(p => p.age < p.life && p.z >= 0.4);
    fizzles = fizzles.filter(f => {
      const age = s.now - f.at;
      if (age > 300) return false;
      const x = sx(laneX(f.lane), Z_STRIKE);
      sprite(glow('#ff5c7a'), x, G.strike, G.L * 0.5, G.L * 0.16, (1 - age / 300) * 0.4);
      return true;
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // ----------------------------------------------------------- typography --

  const LABEL = { perfect: 'PERFECT', great: 'GREAT', almost: 'ALMOST', miss: 'MISS' };
  const TINT = { perfect: '#ffffff', great: '#9ff0ff', almost: '#cbbcff', miss: '#ff8a9e' };

  // Each judgement floats up from its own pad: easy to read, never in the
  // way of the notes still coming, and quiet for anything short of great.
  function judgements(s) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const base = clamp(G.L * 0.125, 10, 17);
    labels = labels.filter(l => {
      const age = s.now - l.at;
      const life = 560;
      if (age > life) return false;
      const quiet = l.grade === 'almost' || l.grade === 'miss';
      const size = base * (quiet ? 0.9 : 1) * (1 + (quiet ? 0.06 : 0.2) * (1 - ease(age / 110)));
      const y = G.strike - G.L * 0.34 - ease(age / 380) * G.L * 0.2;
      ctx.font = `${l.grade === 'perfect' ? 700 : 600} ${size}px ${s.font}`;
      ctx.letterSpacing = `${(size * 0.16).toFixed(1)}px`;
      ctx.globalAlpha = clamp((life - age) / 180) * (quiet ? 0.72 : 1);
      if (l.grade === 'perfect') {
        ctx.shadowColor = s.accent;
        ctx.shadowBlur = 12;
      }
      ctx.fillStyle = TINT[l.grade];
      ctx.fillText(LABEL[l.grade], sx(laneX(l.lane), Z_STRIKE) + size * 0.08, y);
      ctx.shadowBlur = 0;
      return true;
    });
    ctx.letterSpacing = '0px';
    ctx.globalAlpha = 1;
  }

  // A small tag rides in front of each golden run while it is still far away.
  function runTags(s) {
    const seen = new Set();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = s.first; i < s.taps.length; i++) {
      const tap = s.taps[i];
      const Z = Z_STRIKE + s.v * (tap.time - s.t);
      if (Z > Z_FADE) break;
      if (tap.run === null || seen.has(tap.run)) continue;
      seen.add(tap.run);
      const run = s.runs[tap.run];
      if (!run || run.broken || run.hits > 0 || tap.result) continue;
      const alpha = clamp((3.7 - Z) / 0.5) * clamp((Z - 1.5) / 0.5);
      if (alpha <= 0.01) continue;
      const size = clamp((13 * G.unit) / Math.sqrt(Z), 9, 15);
      ctx.font = `700 ${size}px ${s.font}`;
      ctx.letterSpacing = `${(size * 0.22).toFixed(1)}px`;
      ctx.globalAlpha = alpha * 0.92;
      ctx.shadowColor = GOLD;
      ctx.shadowBlur = 10;
      ctx.fillStyle = WHITE_GOLD;
      const gemTop = sy(GOLD_HEIGHT, Z) - ((12 * G.unit) / Z + 1.5) * 2.6;
      ctx.fillText('BOOST RUN', sx(laneX(tap.lane), Z) + size * 0.11, gemTop - size * 0.8);
      ctx.shadowBlur = 0;
    }
    ctx.letterSpacing = '0px';
    ctx.globalAlpha = 1;
  }

  function text(s) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (s.t < 0) {
      const n = Math.ceil(-s.t / s.beat);
      if (n >= 1 && n <= 4) {
        const phase = 1 - (-s.t / s.beat - (n - 1));
        const size = Math.min(84, H * 0.1) * (1.18 - 0.18 * ease(phase * 3));
        ctx.font = `200 ${size}px ${s.font}`;
        ctx.fillStyle = rgba('#ffffff', 0.9 * (1 - phase * 0.6));
        ctx.fillText(String(n), G.cx, G.horizon + G.K * 0.12);
      }
      return;
    }
    if (s.combo !== lastCombo) {
      if (s.combo > lastCombo && s.combo % 25 === 0) surgeAt = s.now;
      lastCombo = s.combo;
    }
    const y = G.horizon + G.K * 0.09;
    // The boost call: big for a moment, then it settles into the combo label.
    // It sits over the sky, clear of the notes on the road.
    const call = (s.now - boostAt) / 1000;
    if (call < 1.2) {
      const size = Math.min(58, H * 0.07, W * 0.1) * (1.25 - 0.25 * ease(call / 0.25));
      ctx.font = `800 ${size}px ${s.font}`;
      ctx.letterSpacing = `${(size * 0.12).toFixed(1)}px`;
      ctx.globalAlpha = clamp((1.2 - call) / 0.4) * clamp(call / 0.06);
      ctx.shadowColor = GOLD;
      ctx.shadowBlur = 28;
      ctx.fillStyle = WHITE_GOLD;
      ctx.fillText('BOOST ×3', G.cx + size * 0.06, Math.max(size * 0.8, G.horizon - G.K * 0.13));
      ctx.shadowBlur = 0;
      ctx.letterSpacing = '0px';
      ctx.globalAlpha = 1;
    }
    if (s.combo >= 4) {
      const age = s.now - s.comboAt;
      const milestone = Math.exp(-(s.now - surgeAt) / 260);
      const pop = 1 + 0.1 * (1 - ease(age / 110)) + 0.25 * milestone;
      const size = Math.min(64, H * 0.075) * pop;
      ctx.font = `200 ${size}px ${s.font}`;
      ctx.fillStyle = s.boost ? WHITE_GOLD : rgba('#ffffff', 0.84);
      if (milestone > 0.05 || s.boost) {
        ctx.shadowColor = s.boost ? GOLD : s.accent;
        ctx.shadowBlur = s.boost ? 18 : 24 * milestone;
      }
      ctx.fillText(String(s.combo), G.cx, y);
      ctx.shadowBlur = 0;
      ctx.font = `${s.boost ? 700 : 600} ${Math.max(10, size * 0.18)}px ${s.font}`;
      ctx.letterSpacing = '3px';
      ctx.fillStyle = s.boost ? GOLD : rgba(s.accent, 0.85);
      ctx.fillText('COMBO', G.cx + 1.5, y + size * 0.62);
      ctx.letterSpacing = '0px';
    }
  }

  // Key letters sit on the pads themselves.
  function keyLabels(s) {
    if (!s.keys.length) return;
    const size = clamp(G.L * 0.13, 10, 19);
    ctx.font = `700 ${size}px ${s.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let lane = 0; lane < G.lanes; lane++) {
      ctx.fillStyle = s.pressed[lane] ? '#ffffff' : rgba(palette[lane].light, 0.7);
      ctx.fillText(s.keys[lane] ?? '', sx(laneX(lane), Z_STRIKE), G.strike + 1, G.L * 0.74);
    }
  }

  function meter(s) {
    if (!s.meter) return;
    const w = Math.min(220, W * 0.4), x = G.cx, y = H - 18;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x - w / 2, y, w, 1);
    ctx.fillRect(x - 0.5, y - 5, 1, 11);
    for (const m of s.meter) {
      const age = s.now - m.at;
      if (age > 2500) continue;
      ctx.fillStyle = rgba(TINT[m.grade], 0.9 * (1 - age / 2500));
      ctx.fillRect(x + (m.error / 0.17) * (w / 2) - 1, y - 4, 2, 9);
    }
  }

  // ------------------------------------------------------------- the ship --

  // Where the tune is right now, in lanes: it glides from the last note's
  // lane to the next one's and arrives exactly as that note does.
  function tune(s, t) {
    let prev = null, next = null;
    for (let i = Math.max(0, s.first - 8); i < s.taps.length; i++) {
      const tap = s.taps[i];
      if (tap.time <= t) prev = tap;
      else { next = tap; break; }
    }
    const at = tap => {
      if (tap.chord === null) return laneX(tap.lane);
      let sum = 0, n = 0;
      for (let i = Math.max(0, tap.id - 3); i < Math.min(s.taps.length, tap.id + 4); i++) {
        if (s.taps[i].chord === tap.chord) { sum += laneX(s.taps[i].lane); n++; }
      }
      return sum / n;
    };
    if (!prev && !next) return 0;
    if (!next) return at(prev);
    if (!prev) return at(next) * smooth(2, 0, (next.time - t) / s.beat);
    const u = (t - prev.time) / Math.max(1e-3, next.time - prev.time);
    return at(prev) + (at(next) - at(prev)) * smooth(0.3, 1, u);
  }

  // The hull in its own units: nose up, wingspan about 140, engines at the bottom.
  function shipBody(accent) {
    // Wings: swept, two-tone, lit from ahead and to the left.
    for (const side of [-1, 1]) {
      const g = ctx.createLinearGradient(side * 8, -34, side * 62, 18);
      g.addColorStop(0, side < 0 ? '#f2f5ff' : '#cad3ef');
      g.addColorStop(1, side < 0 ? '#8e9fcc' : '#6474a1');
      ctx.fillStyle = g;
      poly([side * 8, -36, side * 62, 8, side * 66, 15, side * 56, 19, side * 30, 15, side * 13, 21]);
      ctx.fill();
      // The trailing edge in shadow, with flaps.
      ctx.fillStyle = side < 0 ? 'rgba(40,52,92,0.35)' : 'rgba(26,34,66,0.45)';
      poly([side * 30, 15, side * 56, 19, side * 54, 13, side * 31, 10]);
      ctx.fill();
      ctx.strokeStyle = 'rgba(28,36,70,0.45)';
      ctx.lineWidth = 0.7;
      line(side * 38, 11.5, side * 39, 17);
      line(side * 47, 12.5, side * 48, 18);
      // Panel lines.
      ctx.strokeStyle = 'rgba(30,38,70,0.3)';
      ctx.lineWidth = 0.8;
      line(side * 18, -16, side * 50, 6);
      line(side * 24, -4, side * 30, 15);
      line(side * 36, 1, side * 41, 13);
      // Accent stripe along the leading edge, and a thin second stripe.
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.4;
      line(side * 12, -30, side * 58, 6);
      ctx.strokeStyle = rgba('#ffffff', 0.55);
      ctx.lineWidth = 0.8;
      line(side * 15, -24, side * 52, 7);
      // Winglets standing up at the tips.
      const t = ctx.createLinearGradient(side * 60, -10, side * 68, 16);
      t.addColorStop(0, side < 0 ? '#ffffff' : '#d6ddf4');
      t.addColorStop(1, side < 0 ? '#9fb0db' : '#7787b3');
      ctx.fillStyle = t;
      poly([side * 60, 9, side * 66, -12, side * 69, -11, side * 67, 15]);
      ctx.fill();
      ctx.fillStyle = accent;
      poly([side * 65.5, -10, side * 68.6, -9.5, side * 68.2, -4, side * 65, -4]);
      ctx.fill();
    }
    // Engine pods with intakes and glowing nozzles.
    for (const side of [-1, 1]) {
      const g = ctx.createLinearGradient(side * 15, 0, side * 28, 0);
      g.addColorStop(0, '#56648c');
      g.addColorStop(0.45, side < 0 ? '#d3dbf4' : '#aab6da');
      g.addColorStop(1, '#46527a');
      ctx.fillStyle = g;
      poly([side * 16, -10, side * 26, -7, side * 28, 22, side * 15, 23]);
      ctx.fill();
      ctx.fillStyle = '#1a2240';
      ctx.beginPath();
      ctx.ellipse(side * 21, -8.5, 5, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,28,56,0.5)';
      ctx.lineWidth = 0.7;
      line(side * 16.5, 4, side * 27, 5);
      line(side * 16, 13, side * 27.5, 14);
      ctx.fillStyle = '#2a3354';
      ctx.beginPath();
      ctx.ellipse(side * 21.5, 22.5, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tail fins, canted outward.
    for (const side of [-1, 1]) {
      ctx.fillStyle = side < 0 ? '#dfe5f8' : '#8f9cc6';
      poly([side * 5, 8, side * 15, -12, side * 18, -11, side * 10, 20]);
      ctx.fill();
      ctx.fillStyle = accent;
      poly([side * 14.2, -10.5, side * 17.6, -10, side * 16.4, -6, side * 13, -6]);
      ctx.fill();
    }
    // Fuselage, spine, canopy and the reactor glow behind it.
    const body = ctx.createLinearGradient(-14, 0, 14, 0);
    body.addColorStop(0, '#f6f8ff');
    body.addColorStop(0.5, '#cbd3ee');
    body.addColorStop(1, '#7a87b0');
    ctx.fillStyle = body;
    poly([0, -64, 6, -50, 11, -24, 14, 4, 11, 24, -11, 24, -14, 4, -11, -24, -6, -50]);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    poly([0, -64, -6, -50, -11, -24, -3, -24, -1.5, -50]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,38,70,0.35)';
    ctx.lineWidth = 0.8;
    line(-12.5, -2, 12.5, -2);
    line(-11.5, 12, 11.5, 12);
    const canopy = ctx.createRadialGradient(-2, -34, 1, 0, -27, 15);
    canopy.addColorStop(0, '#effcff');
    canopy.addColorStop(0.35, mix(accent, '#8fd8ff', 0.5));
    canopy.addColorStop(1, '#0b1530');
    ctx.fillStyle = canopy;
    ctx.beginPath();
    ctx.ellipse(0, -27, 6, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(210,222,255,0.7)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.strokeStyle = rgba('#ffffff', 0.6);
    ctx.lineWidth = 0.8;
    line(-2.6, -37, -2.6, -21);
    ctx.fillStyle = '#141b36';
    poly([-4.5, -8, 4.5, -8, 3.5, 18, -3.5, 18]);
    ctx.fill();
  }

  let hull = null;
  function shipImage(accent, k) {
    const key = `${accent}/${k}/${ratio}`;
    if (hull?.key !== key) hull = { key, ...offscreen(-72 * k, -70 * k, 144 * k, 100 * k, () => { ctx.scale(k, k); shipBody(accent); }) };
    return hull;
  }

  function drawShip(s) {
    const k = G.shipScale;
    const dt = Math.min(s.dt, 0.05);
    const knockAge = (s.now - ship.knockAt) / 1000;
    const knocked = knockAge < 1.4 ? Math.exp(-knockAge * 2.6) : 0;
    // A miss shoves the ship off the line; a spring brings it back to the tune.
    const shove = ship.knockDir * 1.25 * knocked * (1 - Math.exp(-knockAge * 30));
    // The spring trails its target by about 2/w, so it aims that far ahead
    // and lands in each note's lane on the beat. On narrow screens the ship
    // keeps its wings on screen.
    const w = 13;
    const target = clamp(tune(s, s.t + 2 / w) * 0.82 + shove, -G.shipRange, G.shipRange);
    ship.v += (w * w * (target - ship.x) - 2 * w * ship.v) * dt;
    ship.x += ship.v * dt;
    ship.kick *= Math.exp(-dt * 8);
    const phase = fract(s.t / s.beat);
    const ride = (1 - Math.cos(phase * Math.PI * 2)) * 0.5;
    const wobble = knocked * Math.sin(knockAge * 26) * 0.5 * ship.knockDir;
    const roll = clamp(ship.v * 0.11, -0.5, 0.5) + wobble + flight.roll * 1.6;
    const x = sx(ship.x, G.shipZ);
    const y = G.shipY - ride * 5 * k - ship.kick * 7 * k + knocked * 12 * k;
    const accent = s.accent;
    const beatLight = Math.exp(-phase * 6);
    const sputter = knocked > 0.05 ? 0.35 + 0.65 * Math.random() : 1;
    const surf = knocked > 0.3 ? '#ff5c7a' : mix(accent, GOLD, boostLevel);
    const fire = mix(accent, WHITE_GOLD, boostLevel);

    // Carving across lanes throws spray off the outside edge of the board.
    const carve = Math.abs(ship.v);
    if (dt > 0 && carve > 0.7 && !s.reduced) {
      ship.spray += carve * dt * 14;
      const side = -Math.sign(ship.v);
      for (; ship.spray >= 1; ship.spray--) {
        spark({
          x: ship.x + side * 0.45, z: G.shipZ + 0.03, y: 0.02,
          vx: side * (0.5 + Math.random() * 1.3), vy: 0.15 + Math.random() * 0.5, vz: -(0.3 + Math.random() * 1.1),
          life: 0.18 + Math.random() * 0.22, white: Math.random() < 0.45, color: mix(surf, '#ffffff', 0.35),
        });
      }
    }

    const cos = Math.cos(roll), sin = Math.sin(roll);
    const at = (px, py) => [x + (px * cos - py * sin) * k, y + (px * sin + py * cos) * k];
    ctx.globalCompositeOperation = 'lighter';
    // Two streams of light trail back from the board, swept aside as it carves.
    const lean = -ship.v * 34 * k;
    for (const side of [-1, 1]) {
      const [bx, by] = at(side * 46, 29);
      const ex = bx + side * 18 * k + lean, ey = H + 6;
      const g = ctx.createLinearGradient(bx, by, ex, ey);
      g.addColorStop(0, rgba(surf, 0.55 * sputter));
      g.addColorStop(1, rgba(surf, 0));
      ctx.strokeStyle = g;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + lean * 0.15, (by + ey) / 2, ex, ey);
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2.2 * k;
      ctx.stroke();
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 10 * k;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(roll);
    ctx.scale(k, k);
    // The board of light the ship surfs on: a glowing crest with a hot rim.
    sprite(glow(surf), 0, 27, 92, 17, 0.5 + 0.3 * boostLevel + 0.25 * ship.kick - 0.2 * knocked);
    ctx.globalAlpha = 1;
    const crest = ctx.createLinearGradient(-70, 0, 70, 0);
    crest.addColorStop(0, rgba(surf, 0));
    crest.addColorStop(0.2, rgba(surf, 0.5 * sputter));
    crest.addColorStop(0.5, rgba(mix(surf, '#ffffff', 0.6), 0.95 * sputter));
    crest.addColorStop(0.8, rgba(surf, 0.5 * sputter));
    crest.addColorStop(1, rgba(surf, 0));
    ctx.fillStyle = crest;
    ctx.beginPath();
    ctx.moveTo(-72, 27);
    ctx.quadraticCurveTo(0, 18 - 6 * ship.kick, 72, 27);
    ctx.quadraticCurveTo(0, 33, -72, 27);
    ctx.fill();
    // Engine flames, longer with energy and hits, white-gold when boosting.
    const flame = (20 + 9 * s.pulse + 16 * ship.kick + 10 * s.energy + 26 * boostLevel) * sputter;
    for (const side of [-1, 1]) {
      sprite(glow(fire), side * 21, 25 + flame * 0.42, 10, flame * 0.75, 0.85);
      sprite(glow('#ffffff'), side * 21, 25 + flame * 0.2, 4, flame * 0.36, 0.75);
    }
    sprite(glow(fire), 0, 26 + flame * 0.35, 7, flame * 0.55, 0.7);
    if (boostLevel > 0.01) sprite(glow(GOLD), 0, -8, 104, 64, 0.24 * boostLevel * (0.85 + 0.3 * s.pulse));
    if (knocked > 0.02) sprite(glow('#ff4d6d'), 0, -6, 80, 50, 0.55 * knocked);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // The hull is painted once per song and scale; the lights on it are live.
    ctx.drawImage(shipImage(accent, k).image, -72, -70, 144, 100);
    ctx.fillStyle = mix(fire, '#ffffff', 0.45);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 21.5, 22.5, 5, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    const core = ctx.createLinearGradient(0, -8, 0, 18);
    core.addColorStop(0, rgba(fire, 0.5 + 0.5 * beatLight));
    core.addColorStop(1, rgba(fire, 0.15));
    ctx.fillStyle = core;
    poly([-3, -6, 3, -6, 2.2, 16, -2.2, 16]);
    ctx.fill();
    // Wingtip lights flash on the beat in the outer lanes' colours.
    const left = palette[0].base, right = palette[palette.length - 1].base;
    sprite(glow(left), -67, -10, 10, 10, 0.35 + 0.65 * beatLight);
    sprite(glow(right), 67, -10, 10, 10, 0.35 + 0.65 * beatLight);
    sprite(glow(fire), 0, 4, 7, 16, 0.35 + 0.45 * beatLight);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }

  function render(s) {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (s.hidden) return;
    geometry(s.lanes);
    s.v = (Z_SPAWN - Z_STRIKE) / s.approachTime;
    boostLevel += ((s.boost ? 1 : 0) - boostLevel) * Math.min(1, s.dt * (s.boost ? 5 : 2.2));
    fly(s);
    // The whole world banks around the middle of the strike line, so the
    // pads barely move while the space ahead tilts into the turn.
    ctx.translate(G.cx, G.strike);
    ctx.rotate(flight.roll);
    ctx.translate(-G.cx, -G.strike);
    road(s);
    starlight(s);
    beatLines(s);
    lanePulses(s);
    receptors(s);
    strikeLine(s);
    keyLabels(s);
    notes(s);
    effects(s);
    if (s.t >= 0) {
      runTags(s);
      judgements(s);
    }
    drawShip(s);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    text(s);
    meter(s);
  }

  function reset() {
    bursts = []; sparks = []; pulses = []; fizzles = []; labels = [];
    lastCombo = 0; surgeAt = -1e9; boostAt = -1e9; boostLevel = 0;
    Object.assign(flight, { amp: 0, roll: 0, d: 0, x: [], y: [], vx: 0, vy: 0 });
    Object.assign(ship, { x: 0, v: 0, kick: 0, knockAt: -1e9, knockDir: 1, spray: 0 });
  }

  // Lane under a screen x position, measured on the strike line. The outer
  // lanes extend to the screen edges so every tap lands somewhere.
  function laneAt(x, lanes) {
    geometry(lanes);
    const X = ((x - G.cx) / Math.cos(flight.roll) * Z_STRIKE) / G.L + G.half;
    return Math.max(0, Math.min(lanes - 1, Math.floor(X)));
  }

  // Where the flight line is heading on screen, for the sky's vanishing point.
  const view = () => (G ? { x: G.L * flight.vx, y: -G.K * flight.vy, roll: flight.roll } : { x: 0, y: 0, roll: 0 });

  return { resize, render, hit, miss, boost, reset, laneAt, get geometry() { return G; }, get view() { return view(); } };
}
