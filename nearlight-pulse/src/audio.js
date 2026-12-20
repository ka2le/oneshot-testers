// Playback, the song clock and short sound effects.
//
// The song clock answers "which moment of the song is reaching the player's
// ears right now?". It pairs the audio hardware's output timestamp with
// performance.now(), so key presses can be judged from their own event
// timestamps instead of from whenever the handler happened to run. The pair
// is smoothed every frame so notes glide without jitter.

const hz = midi => 440 * 2 ** ((midi - 69) / 12);
const curve = v => Math.max(0, Math.min(1, v)) ** 1.6;

export function createAudio() {
  let ctx = null, master, music, effects;
  let tick = null, hiss = null;
  let run = null, preview = null;
  let map = null;
  const volume = { music: 0.8, sfx: 0.6 };

  function ensure() {
    if (ctx) return ctx;
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    ctx = new Context({ latencyHint: 'interactive' });
    master = ctx.createGain();
    music = ctx.createGain();
    effects = ctx.createGain();
    music.gain.value = curve(volume.music);
    effects.gain.value = curve(volume.sfx);
    // A zero-latency soft ceiling. A DynamicsCompressor would add look-ahead
    // delay that the output timestamp cannot see, so it is avoided here.
    const ceiling = ctx.createWaveShaper();
    ceiling.curve = Float32Array.from({ length: 4097 }, (_, i) => {
      const x = i / 2048 - 1;
      const a = Math.abs(x);
      return a < 0.86 ? x : Math.sign(x) * (0.86 + 0.13 * Math.tanh((a - 0.86) / 0.13));
    });
    music.connect(master);
    effects.connect(master);
    master.connect(ceiling).connect(ctx.destination);
    tick = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.03), ctx.sampleRate);
    const data = tick.getChannelData(0);
    let seed = 7, low = 0;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 16807) % 2147483647;
      const white = seed / 1073741823.5 - 1;
      low += 0.35 * (white - low);
      data[i] = (white - low) * Math.exp(-i / (ctx.sampleRate * 0.004));
    }
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const noise = hiss.getChannelData(0);
    for (let i = 0; i < noise.length; i++) {
      seed = (seed * 16807) % 2147483647;
      noise[i] = seed / 1073741823.5 - 1;
    }
    return ctx;
  }

  async function unlock() {
    ensure();
    if (ctx.state !== 'running') await ctx.resume();
  }

  function toBuffers(pcm) {
    ensure();
    const back = ctx.createBuffer(2, pcm.length, pcm.rate);
    back.copyToChannel(pcm.left, 0);
    back.copyToChannel(pcm.right, 1);
    const lead = ctx.createBuffer(1, pcm.length, pcm.rate);
    lead.copyToChannel(pcm.lead, 0);
    return { back, lead, duration: pcm.length / pcm.rate };
  }

  // ---------------------------------------------------------------- clock --

  function heard(perf) {
    const stamp = ctx.getOutputTimestamp?.();
    if (stamp && stamp.contextTime > 0 && stamp.performanceTime > 0) {
      return stamp.contextTime + (perf - stamp.performanceTime) / 1000;
    }
    return ctx.currentTime - (ctx.outputLatency || 0) - (ctx.baseLatency || 0) + (perf - performance.now()) / 1000;
  }

  function sync(perf = performance.now()) {
    if (!ctx || ctx.state !== 'running') return;
    const estimate = heard(perf) - perf / 1000;
    if (map === null || Math.abs(estimate - map) > 0.03) map = estimate;
    else map += (estimate - map) * 0.04;
  }

  function songTime(perf = performance.now()) {
    if (!run) return 0;
    if (run.paused) return run.cursor;
    if (map === null) sync(perf);
    return perf / 1000 + map - run.zero;
  }

  // -------------------------------------------------------------- playback --

  function click(at, accent, bus = effects) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 1960 : 1470, at);
    osc.frequency.exponentialRampToValueAtTime(accent ? 1500 : 1100, at + 0.05);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(accent ? 0.32 : 0.22, at + 0.0015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    osc.connect(gain).connect(bus);
    osc.start(at);
    osc.stop(at + 0.08);
    const noise = ctx.createBufferSource(), ng = ctx.createGain();
    noise.buffer = tick;
    ng.gain.value = accent ? 0.5 : 0.35;
    noise.connect(ng).connect(bus);
    noise.start(at);
    return [osc, noise];
  }

  function stopRun(fade = 0.025) {
    if (!run) return;
    const t = ctx.currentTime;
    if (!run.paused) {
      run.bus.gain.cancelScheduledValues(t);
      run.bus.gain.setValueAtTime(run.bus.gain.value, t);
      run.bus.gain.linearRampToValueAtTime(0, t + fade);
      for (const s of run.sources) try { s.stop(t + fade + 0.01); } catch {}
    }
  }

  // Start a song at song time `from` (negative values give a count-in).
  function play(buffers, from, { beat, countIn = 0 } = {}) {
    ensure();
    stopRun();
    stopPreview();
    const startAt = ctx.currentTime + 0.09;
    const zero = startAt - from;
    const bus = ctx.createGain(), leadBus = ctx.createGain();
    bus.connect(music);
    leadBus.connect(bus);
    const sources = [];
    const offset = Math.max(0, from);
    for (const [buffer, dest] of [[buffers.back, bus], [buffers.lead, leadBus]]) {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(dest);
      source.start(zero + offset, offset);
      sources.push(source);
    }
    for (let k = countIn; k >= 1; k--) {
      const at = zero - k * beat;
      if (at >= startAt - 0.001) sources.push(...click(at, k === countIn, bus));
    }
    run = { zero, bus, leadBus, sources, paused: false, cursor: from, buffers, beat };
  }

  function pause() {
    if (!run || run.paused) return;
    run.cursor = songTime();
    stopRun(0.03);
    run.paused = true;
  }

  function resumeFrom(time) {
    if (!run) return;
    const { buffers, beat } = run;
    play(buffers, time, { beat });
  }

  function stop() {
    stopRun(0.12);
    run = null;
  }

  function duckLead() {
    if (!run || run.paused) return;
    const g = run.leadBus.gain, t = ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0.14, t + 0.03);
    g.setTargetAtTime(1, t + 0.3, 0.12);
  }

  function restoreLead() {
    if (!run || run.paused) return;
    const g = run.leadBus.gain, t = ctx.currentTime;
    if (g.value > 0.98) return;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(1, t + 0.04);
  }

  // ---------------------------------------------------------------- preview --

  function startPreview(buffers, from, to) {
    ensure();
    if (ctx.state !== 'running') return;
    stopPreview();
    const t = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.8, t + 0.9);
    gain.connect(music);
    const sources = [buffers.back, buffers.lead].map(buffer => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = from;
      source.loopEnd = to;
      source.connect(gain);
      source.start(t + 0.02, from);
      return source;
    });
    preview = { gain, sources };
  }

  function stopPreview(fade = 0.35) {
    if (!preview || !ctx) return;
    const { gain, sources } = preview;
    const t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0, t + fade);
    for (const s of sources) try { s.stop(t + fade + 0.02); } catch {}
    preview = null;
  }

  // ---------------------------------------------------------------- effects --

  function voice(freq, at, length, level, type = 'sine', pan = 0, glide = 1) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (glide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * glide, at + length);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    let node = osc.connect(gain);
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      node = node.connect(p);
    }
    node.connect(effects);
    osc.start(at);
    osc.stop(at + length + 0.01);
  }

  // A soft tick on every successful press, plus a quiet chime on the melody
  // note. Grades only change the brightness, never the timing. Golden notes
  // and boosted hits add a high sparkle.
  function hit(grade, midi, pan = 0, sparkle = false) {
    if (!ctx || ctx.state !== 'running' || volume.sfx <= 0) return;
    const t = ctx.currentTime;
    const strength = grade === 'perfect' ? 1 : grade === 'great' ? 0.82 : 0.62;
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = tick;
    gain.gain.value = 0.55 * strength;
    source.connect(gain).connect(effects);
    source.start(t);
    if (midi != null) {
      voice(hz(midi + 12), t, 0.16, 0.05 * strength, 'sine', pan);
      if (grade === 'perfect') voice(hz(midi + 24), t + 0.004, 0.12, 0.018, 'sine', -pan);
    } else {
      voice(1250, t, 0.05, 0.05 * strength, 'triangle', pan, 0.8);
    }
    if (sparkle) voice(hz((midi ?? 84) + 31), t + 0.01, 0.22, 0.014 * strength, 'sine', -pan);
  }

  // A rising rush of air and a bright chord when a boost starts; a soft fall
  // when it ends.
  // The boost call: a rising rush of air and a quick arpeggio on the song's tonic chord.
  function boost(on, tonic = 67, minor = false) {
    if (!ctx || ctx.state !== 'running' || volume.sfx <= 0) return;
    const t = ctx.currentTime;
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = hiss;
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    const length = on ? 0.7 : 0.4;
    filter.frequency.setValueAtTime(on ? 500 : 3200, t);
    filter.frequency.exponentialRampToValueAtTime(on ? 7000 : 260, t + length * 0.8);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(on ? 0.16 : 0.07, t + length * 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    source.connect(filter).connect(gain).connect(effects);
    source.start(t);
    source.stop(t + length + 0.02);
    if (!on) return;
    let root = tonic;
    while (root < 74) root += 12;
    while (root > 85) root -= 12;
    (minor ? [0, 3, 7, 12, 15] : [0, 4, 7, 12, 16]).forEach((step, i) =>
      voice(440 * 2 ** ((root + step - 69) / 12), t + 0.05 + i * 0.045, 0.5, 0.026, 'triangle', i % 2 ? 0.35 : -0.35));
  }

  function miss() {
    if (!ctx || ctx.state !== 'running' || volume.sfx <= 0) return;
    voice(150, ctx.currentTime, 0.12, 0.08, 'sine', 0, 0.45);
  }

  function ui(kind = 'move') {
    if (!ctx || ctx.state !== 'running' || volume.sfx <= 0) return;
    const t = ctx.currentTime;
    if (kind === 'go') {
      voice(660, t, 0.18, 0.06, 'sine');
      voice(990, t + 0.05, 0.22, 0.05, 'sine');
      voice(1320, t + 0.1, 0.3, 0.035, 'sine');
    } else if (kind === 'back') {
      voice(740, t, 0.1, 0.045, 'sine', 0, 0.8);
    } else {
      voice(980, t, 0.07, 0.04, 'sine', 0, 1.06);
    }
  }

  // Calibration: clicks at given song-clock times using a silent run.
  function metronome(beat, count) {
    ensure();
    stopRun();
    stopPreview();
    const startAt = ctx.currentTime + 0.25;
    const bus = ctx.createGain();
    bus.connect(effects);
    const sources = [];
    for (let k = 0; k < count; k++) sources.push(...click(startAt + k * beat, k % 4 === 0, bus));
    run = { zero: startAt, bus, leadBus: bus, sources, paused: false, cursor: 0, buffers: null, beat };
    return { first: 0, beat };
  }

  function setVolume(next) {
    Object.assign(volume, next);
    if (!ctx) return;
    music.gain.setTargetAtTime(curve(volume.music), ctx.currentTime, 0.02);
    effects.gain.setTargetAtTime(curve(volume.sfx), ctx.currentTime, 0.02);
  }

  return {
    unlock, toBuffers, sync, songTime, play, pause, resumeFrom, stop, duckLead, restoreLead, boost,
    startPreview, stopPreview, hit, miss, ui, metronome, setVolume,
    get ready() { return !!ctx && ctx.state === 'running'; },
    get running() { return !!run && !run.paused; },
    latency() { return ctx ? { base: ctx.baseLatency || 0, output: ctx.outputLatency || 0 } : { base: 0, output: 0 }; },
  };
}
