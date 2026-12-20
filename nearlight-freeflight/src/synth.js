// Offline synthesiser. Each song is rendered once into two stems that share a
// clock: the backing track (stereo) and the lead melody (mono). The game
// dips the lead stem when a note is missed, so the tune you play is the tune
// you hear. Everything is generated here; there are no audio files.

export const RATE = 36000;
const TAU = Math.PI * 2;
const SQRT2 = Math.SQRT2;
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
const detune = cents => 2 ** (cents / 1200);

function noise(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return (s >>> 0) / 2147483648 - 1;
  };
}

// PolyBLEP band-limited saw and square.
function blep(t, dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}
const saw = (p, dt) => 2 * p - 1 - blep(p, dt);
const square = (p, dt) => (p < 0.5 ? 1 : -1) + blep(p, dt) - blep((p + 0.5) % 1, dt);

// Topology-preserving state variable filter (Zavalishin).
class Filter {
  constructor() { this.s1 = 0; this.s2 = 0; this.lp = 0; this.bp = 0; this.hp = 0; this.set(1000); }
  set(cutoff, q = 0.707) {
    const g = Math.tan((Math.PI * Math.min(Math.max(cutoff, 10), RATE * 0.45)) / RATE);
    this.k = 1 / q;
    this.a1 = 1 / (1 + g * (g + this.k));
    this.a2 = g * this.a1;
    this.a3 = g * this.a2;
    return this;
  }
  run(x) {
    const v3 = x - this.s2;
    const v1 = this.a1 * this.s1 + this.a2 * v3;
    const v2 = this.s2 + this.a2 * this.s1 + this.a3 * v3;
    this.s1 = 2 * v1 - this.s1;
    this.s2 = 2 * v2 - this.s2;
    this.lp = v2; this.bp = v1; this.hp = x - this.k * v1 - v2;
    return v2;
  }
}

function envelope(t, gate, a, d, s, r) {
  const held = Math.min(t, gate);
  const level = held < a ? held / a : held < a + d ? 1 - ((1 - s) * (held - a)) / d : s;
  if (t <= gate) return level;
  const k = (t - gate) / r;
  return k >= 1 ? 0 : level * (1 - k) * (1 - k);
}

function buffer(seconds) {
  return new Float32Array(Math.max(1, Math.round(seconds * RATE)));
}

function fadeEdges(out, tail = 240) {
  const n = out.length;
  for (let i = 0; i < Math.min(tail, n); i++) out[n - 1 - i] *= i / tail;
  for (let i = 0; i < Math.min(18, n); i++) out[i] *= i / 18;
  return out;
}

// ---------------------------------------------------------------- drums --

const KITS = {
  soft: {
    kick: { f0: 46, f1: 120, pd: 24, decay: 6.2, click: 0.12, drive: 1.2, len: 0.55 },
    snare: { tone: 196, body: 0.5, noise: 0.62, decay: 15, bright: 2700, len: 0.3 },
    clap: { freq: 1250, q: 1.1, decay: 11, tail: 0.6, len: 0.42 },
    hat: { decay: 62, len: 0.12, cut: 6800 }, ohat: { decay: 7.5, len: 0.42, cut: 6800 },
  },
  punch: {
    kick: { f0: 52, f1: 185, pd: 36, decay: 8.4, click: 0.5, drive: 1.9, len: 0.42 },
    snare: { tone: 210, body: 0.6, noise: 0.85, decay: 19, bright: 4200, len: 0.28 },
    clap: { freq: 1500, q: 1.3, decay: 16, tail: 0.5, len: 0.32 },
    hat: { decay: 82, len: 0.1, cut: 7600 }, ohat: { decay: 9, len: 0.4, cut: 7600 },
  },
  house: {
    kick: { f0: 47, f1: 150, pd: 28, decay: 6, click: 0.3, drive: 1.6, len: 0.5 },
    snare: { tone: 200, body: 0.55, noise: 0.8, decay: 17, bright: 3600, len: 0.3 },
    clap: { freq: 1350, q: 1, decay: 10, tail: 0.72, len: 0.46 },
    hat: { decay: 92, len: 0.09, cut: 8000 }, ohat: { decay: 10, len: 0.32, cut: 7600 },
  },
  trance: {
    kick: { f0: 50, f1: 210, pd: 38, decay: 7.4, click: 0.55, drive: 2.1, len: 0.46 },
    snare: { tone: 215, body: 0.6, noise: 0.9, decay: 18, bright: 4400, len: 0.3 },
    clap: { freq: 1600, q: 1.2, decay: 13, tail: 0.62, len: 0.4 },
    hat: { decay: 96, len: 0.08, cut: 8200 }, ohat: { decay: 9, len: 0.36, cut: 7800 },
  },
  dnb: {
    kick: { f0: 55, f1: 220, pd: 46, decay: 10, click: 0.75, drive: 2.2, len: 0.36 },
    snare: { tone: 228, body: 0.8, noise: 1, decay: 13, bright: 4800, len: 0.34 },
    clap: { freq: 1700, q: 1.2, decay: 14, tail: 0.5, len: 0.36 },
    hat: { decay: 108, len: 0.07, cut: 8600 }, ohat: { decay: 11, len: 0.3, cut: 8200 },
  },
};

function kick(p) {
  const out = buffer(p.len);
  const rnd = noise(3);
  let phase = 0;
  const norm = Math.tanh(p.drive);
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const f = p.f0 + (p.f1 - p.f0) * Math.exp(-t * p.pd) + 320 * Math.exp(-t * 400);
    phase += f / RATE;
    if (phase > 1) phase -= 1;
    const amp = t < 0.018 ? 1 : Math.exp(-(t - 0.018) * p.decay);
    const body = Math.sin(TAU * phase) * amp;
    const click = rnd() * Math.exp(-t * 1100) * p.click;
    out[i] = Math.tanh((body + click * 0.6) * p.drive) / norm;
  }
  return fadeEdges(out, 400);
}

function snare(p) {
  const out = buffer(p.len);
  const rnd = noise(11);
  const band = new Filter().set(p.bright, 0.9);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    phase += (p.tone * (1 + 0.45 * Math.exp(-t * 55))) / RATE;
    const body = (Math.sin(TAU * phase) * Math.exp(-t * 26) + 0.35 * Math.sin(TAU * phase * 1.62) * Math.exp(-t * 40)) * p.body;
    const w = rnd();
    band.run(w);
    const hiss = (band.bp * 1.7 + w * 0.22) * Math.exp(-t * p.decay) * p.noise;
    out[i] = Math.tanh((body + hiss) * 1.5) * 0.92;
  }
  return fadeEdges(out);
}

function clap(p) {
  const out = buffer(p.len);
  const rnd = noise(17);
  const band = new Filter().set(p.freq, p.q);
  const spread = 0.0105;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    band.run(rnd());
    let e = 0;
    for (let k = 0; k < 4; k++) {
      const tk = t - k * spread;
      if (tk >= 0) e = Math.max(e, Math.exp(-tk * 190) * (k === 3 ? 1 : 0.82));
    }
    if (t >= 3 * spread) e = Math.max(e, p.tail * Math.exp(-(t - 3 * spread) * p.decay));
    out[i] = band.bp * 2.6 * e;
  }
  return fadeEdges(out);
}

const METAL = [205.3, 304.4, 369.6, 522.7, 540, 800];
function metal(p, seed, decayShape) {
  const out = buffer(p.len);
  const rnd = noise(seed);
  const hp1 = new Filter().set(p.cut, 0.7), hp2 = new Filter().set(p.cut, 0.7);
  const phases = METAL.map(() => 0);
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    let m = 0;
    for (let k = 0; k < METAL.length; k++) {
      phases[k] += (METAL[k] * 1.7) / RATE;
      if (phases[k] > 1) phases[k] -= 1;
      m += phases[k] < 0.5 ? 1 : -1;
    }
    const src = (m / METAL.length) * 0.5 + rnd() * 0.62;
    hp1.run(src);
    hp2.run(hp1.hp);
    out[i] = hp2.hp * decayShape(t) * 1.9;
  }
  return fadeEdges(out);
}
const hat = p => metal(p, 23, t => Math.exp(-t * p.decay));
const crash = () => metal({ len: 2.4, cut: 4200 }, 29, t => Math.exp(-t * 1.45) * (0.75 + 0.25 * Math.exp(-t * 18)));

function shaker() {
  const out = buffer(0.14);
  const rnd = noise(31);
  const band = new Filter().set(6200, 0.8);
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    band.run(rnd());
    out[i] = band.bp * 2.2 * Math.min(1, t / 0.006) * Math.exp(-t * 38);
  }
  return fadeEdges(out);
}

function ride() {
  const out = buffer(1.3);
  const rnd = noise(37);
  const hp = new Filter().set(6000, 0.7);
  const partials = [1950, 2730, 3880, 5170];
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    let ping = 0;
    for (let k = 0; k < partials.length; k++) ping += Math.sin(TAU * partials[k] * t) / (k + 1.5);
    hp.run(rnd());
    out[i] = ping * 0.4 * Math.exp(-t * 2.8) + hp.hp * 0.55 * Math.exp(-t * 9);
  }
  return fadeEdges(out);
}

function riser(seconds) {
  const out = buffer(seconds + 0.01);
  const rnd = noise(41);
  const band = new Filter();
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const u = Math.min(1, t / seconds);
    if (i % 16 === 0) band.set(380 * 22 ** u, 1.6);
    band.run(rnd());
    phase += (170 + 880 * u * u) / RATE;
    out[i] = (band.bp * 1.9 + Math.sin(TAU * phase) * 0.12) * u * u;
  }
  return fadeEdges(out, 300);
}

function impact() {
  const out = buffer(1.7);
  const rnd = noise(43);
  const low = new Filter().set(900, 0.7);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    phase += (31 + 52 * Math.exp(-t * 6)) / RATE;
    const boom = Math.sin(TAU * phase) * Math.exp(-t * 3.1);
    low.run(rnd());
    out[i] = Math.tanh((boom + low.lp * 0.9 * Math.exp(-t * 8)) * 1.4) * 0.9;
  }
  return fadeEdges(out, 800);
}

// --------------------------------------------------------------- tonal --

function oscillators(count, cents, seed) {
  const rnd = noise(seed);
  return Array.from({ length: count }, (_, i) => ({ ratio: detune(cents[i] ?? 0), phase: (rnd() + 1) / 2 }));
}

function bass(type, midi, gate) {
  const f = hz(midi);
  const out = buffer(gate + 0.08);
  const dt = f / RATE;
  const lp = new Filter();
  let p = 0, q = 0, r = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    p = (p + dt) % 1;
    let x;
    if (type === 'sub') {
      x = Math.tanh((Math.sin(TAU * p) + 0.32 * Math.sin(2 * TAU * p) + 0.12 * Math.sin(3 * TAU * p)) * 1.5) / Math.tanh(1.5);
      out[i] = x * envelope(t, gate, 0.005, 0, 1, 0.06);
      continue;
    }
    if (type === 'funk') {
      if (i % 8 === 0) lp.set(260 + 2700 * Math.exp(-t * 15), 2.3);
      x = lp.run(square(p, dt) * 0.8) + 0.55 * Math.sin(TAU * p);
      out[i] = Math.tanh(x * 1.2) * envelope(t, gate, 0.002, 0.08, 0.85, 0.03);
      continue;
    }
    if (type === 'reese') {
      q = (q + dt * detune(16)) % 1;
      r = (r + dt * detune(-15)) % 1;
      if (i === 0) lp.set(640, 0.9);
      x = lp.run((saw(q, dt) + saw(r, dt)) * 0.55) + 0.65 * Math.sin(TAU * p);
      out[i] = Math.tanh(x * 1.7) * 0.85 * envelope(t, gate, 0.012, 0, 1, 0.07);
      continue;
    }
    // saw (house) and roll (trance)
    const roll = type === 'roll';
    if (i % 8 === 0) lp.set((roll ? 380 : 320) + (roll ? 1500 : 2200) * Math.exp(-t * (roll ? 22 : 13)), 1.25);
    x = lp.run(saw(p, dt) * 0.85) + 0.5 * Math.sin(TAU * p);
    out[i] = Math.tanh(x * 1.25) * envelope(t, gate, 0.002, 0.1, 0.88, 0.03);
  }
  return fadeEdges(out);
}

const PADS = {
  warm: { cents: [0, 8, -9], cut: 1300, q: 0.62, a: 0.45, d: 0.3, s: 0.85, r: 0.95 },
  soft: { cents: [0, 7, -8], cut: 1900, q: 0.7, a: 0.22, d: 0.3, s: 0.8, r: 0.7 },
  pump: { cents: [0, 6, -6, 14, -14], cut: 2600, q: 0.7, a: 0.03, d: 0.3, s: 0.8, r: 0.35 },
  supersaw: { cents: [0, 8, -8, 20, -20], cut: 3300, q: 0.7, a: 0.05, d: 0.4, s: 0.85, r: 0.5 },
  dark: { cents: [0, 9, -10], cut: 900, q: 0.8, a: 0.5, d: 0.5, s: 0.9, r: 1.2, sub: true },
};

function pad(type, midi, gate) {
  const p = PADS[type] ?? PADS.soft;
  const f = hz(midi);
  const out = buffer(gate + p.r);
  const oscs = oscillators(p.cents.length, p.cents, midi * 7 + 3);
  const lp = new Filter().set(p.cut, p.q);
  let sub = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    let x = 0;
    for (const o of oscs) {
      const dt = (f * o.ratio) / RATE;
      o.phase = (o.phase + dt) % 1;
      x += saw(o.phase, dt);
    }
    x /= oscs.length;
    if (p.sub) { sub = (sub + f / 2 / RATE) % 1; x += square(sub, f / 2 / RATE) * 0.25; }
    out[i] = lp.run(x) * envelope(t, gate, p.a, p.d, p.s, p.r);
  }
  return fadeEdges(out);
}

function fm(f, t, ratio, index, phaseOffset = 0) {
  return Math.sin(TAU * f * t + index * Math.sin(TAU * f * ratio * t + phaseOffset));
}

function lead(type, midi, gate) {
  const f = hz(midi);
  const tail = { flute: 0.18, glass: 0.3, pluck: 0.16, supersaw: 0.24, saw: 0.16 }[type] ?? 0.2;
  const out = buffer(gate + tail);
  const rnd = noise(midi * 13 + 5);
  const lp = new Filter();
  const air = new Filter().set(2600, 0.7);
  const oscs = type === 'supersaw' ? oscillators(5, [0, 11, -11, 24, -24], midi) : type === 'saw' ? oscillators(2, [7, -7], midi) : null;
  let p = 0, sub = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    let x;
    if (type === 'flute') {
      const vib = 1 + 0.0045 * Math.min(1, Math.max(0, (t - 0.18) / 0.3)) * Math.sin(TAU * 5.3 * t);
      p = (p + (f * vib) / RATE) % 1;
      air.run(rnd());
      x = Math.sin(TAU * p) + 0.22 * Math.sin(2 * TAU * p) + 0.07 * Math.sin(3 * TAU * p);
      x += air.lp * (0.05 + 0.2 * Math.exp(-t * 45));
      out[i] = x * 0.8 * envelope(t, gate, 0.012, 0.1, 0.92, tail);
    } else if (type === 'glass') {
      const index = 2.1 * Math.exp(-t * 7) + 0.45;
      x = fm(f, t, 2, index) + 0.14 * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 3);
      out[i] = x * 0.8 * envelope(t, gate, 0.003, 0.28, 0.55, tail);
    } else if (type === 'pluck') {
      const dt = f / RATE;
      p = (p + dt) % 1;
      if (i % 8 === 0) lp.set(650 + 4600 * Math.exp(-t * 10), 1.35);
      x = lp.run(saw(p, dt) * 0.65 + square(p, dt) * 0.35);
      sub = (sub + f / 2 / RATE) % 1;
      x += Math.sin(TAU * sub) * 0.16;
      out[i] = x * envelope(t, gate, 0.002, 0.24, 0.42, tail);
    } else if (type === 'supersaw') {
      const vib = 1 + 0.003 * Math.min(1, Math.max(0, (t - 0.3) / 0.3)) * Math.sin(TAU * 5.6 * t);
      x = 0;
      for (const o of oscs) {
        const dt = (f * o.ratio * vib) / RATE;
        o.phase = (o.phase + dt) % 1;
        x += saw(o.phase, dt);
      }
      x /= 3;
      sub = (sub + f / 2 / RATE) % 1;
      x += Math.sin(TAU * sub) * 0.22;
      if (i % 8 === 0) lp.set(4600 + 1800 * Math.exp(-t * 7), 0.8);
      out[i] = lp.run(x) * 0.85 * envelope(t, gate, 0.008, 0.2, 0.9, tail);
    } else {
      x = 0;
      for (const o of oscs) {
        const dt = (f * o.ratio) / RATE;
        o.phase = (o.phase + dt) % 1;
        x += saw(o.phase, dt);
      }
      sub = (sub + f / 2 / RATE) % 1;
      x = x * 0.5 + square(sub, f / 2 / RATE) * 0.32;
      if (i % 8 === 0) lp.set(2500 + 3200 * Math.exp(-t * 9), 1.5);
      out[i] = Math.tanh(lp.run(x) * 1.4) * 0.85 * envelope(t, gate, 0.004, 0.15, 0.85, tail);
    }
  }
  return fadeEdges(out);
}

function arp(type, midi, gate) {
  const f = hz(midi);
  const length = Math.min(gate + 0.25, type === 'ep' ? 1.6 : 0.9);
  const out = buffer(length);
  const lp = new Filter();
  let p = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    let x;
    if (type === 'ep') {
      x = fm(f, t, 1, 1.5 * Math.exp(-t * 10) + 0.15) + Math.sin(TAU * f * 7 * t) * Math.exp(-t * 35) * 0.12;
      x *= Math.exp(-t * 2.6);
    } else if (type === 'glass') {
      x = fm(f, t, 3.01, 1.4 * Math.exp(-t * 12) + 0.1) * Math.exp(-t * 5);
    } else {
      const dt = f / RATE;
      p = (p + dt) % 1;
      if (i % 8 === 0) lp.set(500 + 4200 * Math.exp(-t * 18), 1.2);
      x = lp.run(saw(p, dt)) * Math.exp(-t * 7);
    }
    out[i] = x * envelope(t, gate, 0.002, 0, 1, 0.12);
  }
  return fadeEdges(out);
}

function bell(type, midi, gate) {
  const f = hz(midi);
  const out = buffer(Math.min(gate + 1.4, 3.2));
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const x = type === 'chime'
      ? fm(f, t, 2, 1.1 * Math.exp(-t * 3) + 0.2) * Math.exp(-t * 1.9) + Math.sin(TAU * f * 4.2 * t) * Math.exp(-t * 5) * 0.1
      : fm(f, t, 3.5, 2.2 * Math.exp(-t * 4) + 0.3) * Math.exp(-t * 2.3);
    out[i] = x * Math.min(1, t / 0.002) * 0.85;
  }
  return fadeEdges(out, 600);
}

function stab(midi, gate) {
  const f = hz(midi);
  const out = buffer(gate + 0.3);
  const lp = new Filter();
  let a = 0, b = 0.37;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const dt = f / RATE;
    a = (a + dt * detune(9)) % 1;
    b = (b + dt * detune(-9)) % 1;
    if (i % 8 === 0) lp.set(380 + 3300 * Math.exp(-t * 24), 1.1);
    out[i] = lp.run((saw(a, dt) + saw(b, dt)) * 0.5) * Math.exp(-t * 6) * envelope(t, gate, 0.002, 0, 1, 0.12);
  }
  return fadeEdges(out);
}

function synthesise(event, sound, beat) {
  const kit = KITS[sound.kit] ?? KITS.punch;
  const gate = event.gate * beat;
  switch (event.kind) {
    case 'kick': return kick(kit.kick);
    case 'snare': return snare(kit.snare);
    case 'clap': return clap(kit.clap);
    case 'hat': return hat(kit.hat);
    case 'ohat': return hat(kit.ohat);
    case 'shaker': return shaker();
    case 'ride': return ride();
    case 'crash': return crash();
    case 'riser': return riser(gate);
    case 'impact': return impact();
    case 'bass': return bass(sound.bass, event.midi, gate);
    case 'pad': return pad(sound.pad, event.midi, gate);
    case 'stab': return stab(event.midi, gate);
    case 'arp': return arp(sound.arp, event.midi, gate);
    case 'bell': return bell(sound.bell, event.midi, gate);
    case 'lead': case 'lead2': return lead(sound.lead, event.midi, gate);
    default: return null;
  }
}

// ----------------------------------------------------------------- mix --

const LEVEL = { kick: 0.92, snare: 0.4, clap: 0.44, hat: 0.15, ohat: 0.12, shaker: 0.1, ride: 0.085, crash: 0.16, riser: 0.2,
  impact: 0.42, bass: 0.48, pad: 0.075, arp: 0.095, stab: 0.075, lead: 0.31, lead2: 0.1, bell: 0.3 };
const REVERB = { snare: 0.1, clap: 0.22, hat: 0.02, ohat: 0.06, shaker: 0.06, ride: 0.12, crash: 0.24, riser: 0.3, impact: 0.12,
  pad: 0.45, arp: 0.32, stab: 0.28, lead: 0.24, lead2: 0.3, bell: 0.55 };
const ECHO = { arp: 0.26, stab: 0.16, lead2: 0.12 };
// Lead patches differ a lot in loudness; these bring each melody forward
// to roughly 5-6 dB under the backing so the notes you play stay audible.
const LEAD_GAIN = { flute: 1.5, glass: 1.45, pluck: 4.6, supersaw: 1.95, saw: 1.45 };
const DUCK = { bass: 0.9, pad: 1, arp: 0.7, stab: 0.6, lead2: 0.5, riser: 0.2 };

const now = () => (globalThis.performance ?? Date).now();
const yieldTask = () => globalThis.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0));

function pingPong(input, left, right, delay, feedback, mix) {
  const n = Math.max(1, Math.round(delay * RATE));
  const lineL = new Float32Array(n), lineR = new Float32Array(n);
  let w = 0, dampL = 0, dampR = 0;
  for (let i = 0; i < input.length; i++) {
    const outL = lineL[w], outR = lineR[w];
    dampL += 0.45 * (outL - dampL);
    dampR += 0.45 * (outR - dampR);
    lineL[w] = input[i] + dampR * feedback;
    lineR[w] = dampL * feedback;
    left[i] += outL * mix;
    right[i] += outR * mix;
    if (++w === n) w = 0;
  }
}

function monoEcho(signal, delay, feedback, mix) {
  const n = Math.max(1, Math.round(delay * RATE));
  const line = new Float32Array(n);
  let w = 0, damp = 0;
  for (let i = 0; i < signal.length; i++) {
    const out = line[w];
    damp += 0.4 * (out - damp);
    line[w] = signal[i] + damp * feedback;
    signal[i] += out * mix;
    if (++w === n) w = 0;
  }
}

// A compact Freeverb: parallel damped combs into series allpasses.
function reverb(input, left, right, amount) {
  const scale = RATE / 44100;
  const combs = [1116, 1188, 1277, 1356, 1422, 1491];
  const make = spread => combs.map(c => ({ buf: new Float32Array(Math.round((c + spread) * scale)), i: 0, store: 0 }));
  const passes = spread => [556, 441].map(c => ({ buf: new Float32Array(Math.round((c + spread) * scale)), i: 0 }));
  const cl = make(0), cr = make(23), al = passes(0), ar = passes(23);
  const feedback = 0.84, damp = 0.26;
  const predelay = Math.round(0.018 * RATE);
  const gain = 0.015 * 3 * amount;
  const step = (bank, aps, x) => {
    let y = 0;
    for (const c of bank) {
      const out = c.buf[c.i];
      c.store = out * (1 - damp) + c.store * damp;
      c.buf[c.i] = x + c.store * feedback;
      if (++c.i === c.buf.length) c.i = 0;
      y += out;
    }
    for (const a of aps) {
      const b = a.buf[a.i];
      a.buf[a.i] = y + b * 0.5;
      if (++a.i === a.buf.length) a.i = 0;
      y = b - y;
    }
    return y;
  };
  for (let i = 0; i < input.length; i++) {
    const x = i >= predelay ? input[i - predelay] : 0;
    left[i] += step(cl, al, x) * gain;
    right[i] += step(cr, ar, x) * gain;
  }
}

function sweep(left, right, from, to, f0, f1, mode) {
  const fl = new Filter(), fr = new Filter();
  const start = Math.max(0, Math.round(from)), end = Math.min(left.length, Math.round(to));
  for (let i = start; i < end; i++) {
    if ((i - start) % 32 === 0) {
      const u = (i - start) / Math.max(1, end - start);
      const fc = f0 * (f1 / f0) ** u;
      fl.set(fc, 0.75); fr.set(fc, 0.75);
    }
    fl.run(left[i]); fr.run(right[i]);
    left[i] = mode === 'lowpass' ? fl.lp : fl.hp;
    right[i] = mode === 'lowpass' ? fr.lp : fr.hp;
  }
}

// Render an arrangement. Returns null if shouldContinue() turns false.
export async function renderSong(arrangement, shouldContinue = () => true) {
  const { song, beat, events, automation } = arrangement;
  const sound = song.sound;
  const length = Math.ceil(arrangement.duration * RATE);
  const left = new Float32Array(length), right = new Float32Array(length);
  const melody = new Float32Array(length);
  const wet = new Float32Array(length), echo = new Float32Array(length);
  const duck = new Float32Array(length).fill(1);
  const cache = new Map();
  let slice = now();
  const breathe = async () => {
    if (now() - slice < 10) return true;
    await yieldTask();
    slice = now();
    return shouldContinue();
  };

  // Sidechain: a quick dip under every kick, released over part of a beat.
  const release = Math.round(Math.min(0.3, beat * 0.55) * RATE), attack = Math.round(0.004 * RATE);
  for (const e of events) {
    if (e.kind !== 'kick') continue;
    const at = Math.round(e.beat * beat * RATE);
    for (let i = Math.max(0, at - attack); i < Math.min(length, at + release); i++) {
      const shape = i < at ? (i - (at - attack)) / attack : (1 - (i - at) / release) ** 2;
      duck[i] = Math.min(duck[i], 1 - shape);
    }
  }

  const reverbScale = (sound.reverb ?? 0.3) / 0.3;
  const echoScale = (sound.delay ?? 0.25) / 0.25;
  const pump = sound.pump ?? 0.4;
  for (const e of events) {
    const key = `${e.kind}/${e.midi}/${e.gate}`;
    let samples = cache.get(key);
    if (!samples) {
      samples = synthesise(e, sound, beat);
      cache.set(key, samples);
    }
    if (!samples) continue;
    const start = Math.round(e.beat * beat * RATE);
    const n = Math.min(samples.length, length - start);
    const gain = (LEVEL[e.kind] ?? 0.2) * e.vel * (e.kind === 'lead' || e.kind === 'lead2' ? LEAD_GAIN[sound.lead] ?? 1 : 1);
    const angle = ((e.pan + 1) * Math.PI) / 4;
    const gl = gain * Math.cos(angle) * SQRT2, gr = gain * Math.sin(angle) * SQRT2;
    const sendR = gain * (REVERB[e.kind] ?? 0) * reverbScale;
    const sendE = gain * (ECHO[e.kind] ?? 0) * echoScale;
    const dk = (DUCK[e.kind] ?? 0) * pump;
    const lead = e.stem === 'lead';
    for (let i = 0; i < n; i++) {
      const j = start + i;
      let s = samples[i];
      if (dk) s *= 1 - dk * (1 - duck[j]);
      if (lead) melody[j] += s * gain;
      else { left[j] += s * gl; right[j] += s * gr; }
      wet[j] += s * sendR;
      echo[j] += s * sendE;
    }
    if (!(await breathe())) return null;
  }

  pingPong(echo, left, right, beat * 0.75, 0.42, 0.55);
  if (!(await breathe())) return null;
  monoEcho(melody, beat * 0.75, 0.3, 0.22 * echoScale);
  if (!(await breathe())) return null;
  reverb(wet, left, right, 1);
  if (!(await breathe())) return null;
  for (const a of automation) {
    sweep(left, right, a.from * beat * RATE, a.to * beat * RATE, a.f0, a.f1, a.type);
  }
  if (!(await breathe())) return null;

  // Loudness: aim for a consistent level across songs, then a lookahead
  // limiter shared by both stems so their sum never clips.
  let energy = 0;
  for (let i = 0; i < length; i += 4) {
    const l = left[i] + melody[i], r = right[i] + melody[i];
    energy += l * l + r * r;
  }
  const rms = Math.sqrt(energy / (length / 4) / 2) || 1;
  const makeup = Math.max(0.4, Math.min(3, 0.2 / rms));
  const ceiling = 0.9;
  const gainCurve = wet; // reuse memory
  for (let i = 0; i < length; i++) {
    const peak = Math.max(Math.abs(left[i] + melody[i]), Math.abs(right[i] + melody[i])) * makeup;
    gainCurve[i] = peak > ceiling ? ceiling / peak : 1;
  }
  const look = Math.round(0.004 * RATE);
  for (let i = length - 2, g = 1; i >= 0; i--) {
    g = Math.min(gainCurve[i], g + 1 / look);
    gainCurve[i] = g;
  }
  const rel = 1 - Math.exp(-1 / (0.09 * RATE));
  for (let i = 0, g = 1; i < length; i++) {
    g = Math.min(gainCurve[i], g + (1 - g) * rel);
    const k = g * makeup;
    left[i] *= k; right[i] *= k; melody[i] *= k;
  }
  // A short fade so the reverb tail ends cleanly.
  const fade = Math.round(1.2 * RATE);
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    const j = length - 1 - i;
    left[j] *= k; right[j] *= k; melody[j] *= k;
  }
  return { left, right, lead: melody, rate: RATE, length };
}
