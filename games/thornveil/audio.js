'use strict'
;(() => {
  let ctx, mix, distant, hiss, wind, bass, pedal, tension, strings, reed
  let awake = false,
    region = -1,
    danger = -1,
    stride = 0,
    foot = 0,
    casts = 0
  let nextCall = 0,
    nextNote = 0,
    nextBeat = 0,
    nextPulse = 0,
    pulse = 0,
    note = 0
  const recent = new Map()
  const following = []
  const rand = (a, b) => a + Math.random() * (b - a)
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
  const hz = (step) => 146.83 * 2 ** (step / 12)
  const distanceGain = (d) => 1 / (1 + clamp(d, 0, 40) * 0.051)

  function gain(dest, level) {
    const g = ctx.createGain()
    g.gain.value = level
    g.connect(dest)
    return g
  }

  function spatial(dest, pan, moving = false) {
    if (!ctx.createStereoPanner || (!pan && !moving)) return dest
    const p = ctx.createStereoPanner()
    p.pan.value = clamp(pan, -1, 1)
    p.connect(dest)
    return p
  }

  function filter(dest, freq, q, type = 'bandpass') {
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    f.Q.value = q
    f.connect(dest)
    return f
  }

  function oscillator(dest, frequency, type = 'sine') {
    const o = ctx.createOscillator()
    if (typeof type === 'string') o.type = type
    else o.setPeriodicWave(type)
    o.frequency.value = frequency
    o.connect(dest)
    return o
  }

  function noise(dest) {
    const n = ctx.createBufferSource()
    n.buffer = hiss
    n.loop = true
    n.connect(dest)
    return n
  }

  function sway(param, depth, frequency) {
    oscillator(gain(param, depth), frequency).start()
  }

  // Give sustained notes and growls distinct overtones without a stack
  // of detuned oscillators per note.
  function timbre(harmonics) {
    return ctx.createPeriodicWave(new Float32Array(harmonics.length), Float32Array.from(harmonics))
  }

  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    ctx = new Audio({ latencyHint: 'interactive' })
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -11
    limiter.knee.value = 10
    limiter.ratio.value = 5
    limiter.attack.value = 0.004
    limiter.release.value = 0.15
    limiter.connect(ctx.destination)
    mix = gain(limiter, 0.88)
    distant = filter(mix, 3300, -3, 'lowpass')
    strings = timbre([0, 1, 0.36, 0.18, 0.06, 0.09, 0.03, 0.015])
    reed = timbre([0, 0.9, 0.3, 0.6, 0.18, 0.14, 0.2, 0.32, 0.05, 0.15])

    // Two distant reflections, damped on every trip through the trees.
    for (const side of [-1, 1]) {
      const delay = ctx.createDelay()
      delay.delayTime.value = side < 0 ? 0.179 : 0.257
      mix.connect(delay)
      const air = filter(gain(spatial(limiter, side * 0.78), 0.14), 2250, -4, 'lowpass')
      delay.connect(air)
      air.connect(gain(delay, 0.27))
    }

    // All wind, leaves, footsteps and spells sample this shared noise bed.
    hiss = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const data = hiss.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

    wind = gain(mix, 0)
    wind.gain.setTargetAtTime(0.61, ctx.currentTime, 0.55)
    for (const side of [-1, 1]) {
      const trees = spatial(wind, 0.8 * side)
      const air = filter(gain(trees, 0.13), 280, 0.76)
      sway(air.frequency, 155, side < 0 ? 0.071 : 0.052)
      const leaves = filter(gain(trees, 0.012), 2600, 0.7)
      sway(leaves.frequency, 1200, side < 0 ? 0.16 : 0.29)
      const n = noise(air)
      n.connect(leaves)
      n.start(0, Math.random() * 4)
    }

    bass = gain(mix, 0)
    const drone = oscillator(bass, hz(-12))
    drone.start()
    pedal = oscillator(gain(bass, 0.54), hz(0))
    sway(pedal.frequency, 0.52, 0.1)
    pedal.start()
    tension = gain(mix, 0)
    const bow = oscillator(tension, hz(-5), strings)
    sway(bow.frequency, 0.7, 0.67)
    bow.start()
    oscillator(gain(tension, 0.63), hz(-5) + 2.1).start()
    nextNote = ctx.currentTime + 1.2
    nextCall = ctx.currentTime + rand(2.5, 5)
  }

  function start() {
    try {
      if (!ctx) init()
      if (!mix) return
      awake = true
      // Always issue resume in the gesture, even if a pending suspend has
      // not yet been reflected in context.state.
      ctx.resume().catch(() => {})
    } catch {
      awake = false
    }
  }

  function pause() {
    awake = false
    if (ctx) ctx.suspend().catch(() => {})
  }

  // Only moving threats retain a channel. Keep the whole cue together
  // through a turn, and let the next actual impact end a rush.
  function follow(event, actor, listener, pan, level, duration) {
    const stereo = spatial(mix, pan, true)
    const air = filter(stereo, 7300, -3, 'lowpass')
    const volume = gain(air, level)
    const until = ctx.currentTime + duration
    following.push({ event, actor, listener, stereo, air, volume, until, next: 0 })
    return volume
  }

  function track(now) {
    for (let i = following.length - 1; i >= 0; i--) {
      const { event, actor, listener, stereo, air, volume, until, next } = following[i]
      if (now >= until || actor.hp <= 0 || (event === 'dash' && !actor.dash)) {
        volume.gain.setTargetAtTime(0, now, 0.025)
        following.splice(i, 1)
        continue
      }
      if (now < next) continue
      following[i].next = now + 0.03
      const x = actor.x - listener.x,
        s = actor.s - listener.s
      const d = Math.hypot(x, s)
      const angle = Math.atan2(x, s) - listener.yaw
      const back = Math.max(0, -Math.cos(angle))
      stereo.pan?.setTargetAtTime(Math.sin(angle) * 0.94, now, 0.021)
      volume.gain.setTargetAtTime(distanceGain(d), now, 0.03)
      air.frequency.setTargetAtTime(8800 / (1 + 0.081 * d + 2.8 * back), now, 0.036)
    }
  }

  // Each sound shares one position and clock across all of its layers.
  // Every transient schedules its own end and retains no references.
  function voice(pan = 0, level = 1, output = mix, wait = 0) {
    const dest = spatial(output, pan)
    const now = ctx.currentTime + 0.003 + wait
    function layer(type, begin, end, len, volume, attack = 0.004, delay = 0) {
      const start = now + delay,
        peak = start + attack,
        stop = start + len
      const amp = gain(dest, 0)
      const band = typeof type === 'number' && filter(amp, begin, type)
      const src = band ? noise(band) : oscillator(amp, begin, type)
      const frequency = band ? band.frequency : src.frequency
      frequency.setValueAtTime(begin, start)
      frequency.exponentialRampToValueAtTime(end, stop)
      const v = volume * level
      amp.gain.setValueAtTime(0, start)
      amp.gain.linearRampToValueAtTime(v, peak)
      amp.gain.exponentialRampToValueAtTime(v * 0.002, stop)
      amp.gain.linearRampToValueAtTime(0, stop + 0.004)
      if (band) src.start(start, Math.random() * 4)
      else src.start(start)
      src.stop(stop + 0.005)
    }
    const tone = (...args) => layer('sine', ...args)
    const wood = (...args) => layer('triangle', ...args)
    const string = (...args) => layer(strings, ...args)
    const growl = (...args) => layer(reed, ...args)
    const rush = (...args) => layer(0.7, ...args)
    const whisper = (...args) => layer(5, ...args)
    function bell(f, delay, volume, len = 1.65) {
      tone(f, f * 0.997, len, volume, 0.012, delay)
      tone(f * 2.71, f * 2.7, len * 0.32, volume * 0.28, 0.002, delay)
    }
    return { tone, wood, string, growl, rush, whisper, bell }
  }

  const seeds = { hare: 156, squirrel: 920, owl: 488, stag: 116, druid: 73, fox: 638, boar: 91, moth: 730 }
  const gaps = {
    cast: 0.12,
    hit: 0.067,
    kill: 0.085,
    attack: 0.061,
    charge: 0.094,
    dash: 0.18,
    bloom: 0.12,
    shatter: 0.115,
    appear: 0.22,
    hurt: 0.14,
    heal: 0.3,
  }
  function play(event, kind = '', pan = 0, distance = 0, castTime = 0.67, actor, listener) {
    if (!awake || ctx.state === 'closed') return
    if (event === 'shatter' && distance > 11 && kind !== 'boar' && kind !== 'fox') return
    const now = ctx.currentTime
    if (now < (recent.get(event) || 0)) return
    recent.set(event, now + (gaps[event] || 0.6))
    const range = distanceGain(distance)
    const moving = actor && listener && (event === 'dash' || event === 'charge')
    const delay = event === 'hit' || event === 'kill' ? 0.029 + Math.min(distance, 30) * 0.0014 : 0
    const out = moving
      ? follow(event, actor, listener, pan * 0.94, range, event === 'dash' ? 1.4 : castTime)
      : distance > 11
        ? distant
        : mix
    const { tone, wood, string, growl, rush, whisper, bell } = moving
      ? voice(0, 1, out)
      : voice(pan * 0.94, range, out, delay)
    const k = rand(0.94, 1.06)
    const f = (seeds[kind] || 196) * k
    switch (event) {
      case 'cast': {
        const chime = hz([24, 31, 26, 29, 24, 19][casts++ % 6])
        tone(264 * k, 54, 0.21, 0.21)
        rush(3630 * k, 317, 0.21, 0.21, 0.009)
        whisper(720 * k, 3200, 0.17, 0.16, 0.023)
        tone(chime * 1.48, chime, 0.21, 0.044, 0.004, 0.007)
        tone(chime * 2.01, chime * 2, 0.43, 0.018, 0.006, 0.04)
        break
      }
      case 'hit':
        rush(2140 * k, 595, 0.15, 0.34)
        wood(295 * k, 86, 0.17, 0.18)
        string(f * 1.19, f * 0.68, 0.29, 0.09, 0.014)
        break
      case 'kill':
        rush(560 * k, 87, 0.54, 0.47)
        wood(188 * k, 38, 0.46, 0.24)
        growl(f * 1.07, f * 0.41, 0.55, 0.11, 0.045)
        for (let i = 0; i < 3; i++) {
          const shard = hz([36, 31, 24][i]) * rand(0.98, 1.02)
          tone(shard, shard * 0.97, 0.48, 0.046, 0.003, i * 0.046)
        }
        break
      case 'appear':
        whisper(2860 * k, 370, 0.64, 0.25, 0.17)
        string(f * 0.67, f, 0.73, 0.068, 0.18)
        break
      case 'charge':
        if (kind === 'boar') {
          rush(712, 234, castTime, 0.49, castTime * 0.46)
          growl(f * 0.62, f * 1.15, castTime, 0.22, castTime * 0.47)
          growl(f * 1.31, f * 2.37, castTime, 0.13, castTime * 0.65)
          rush(1260, 210, 0.31, 0.29, 0.017, 0.07)
        } else if (kind === 'fox') {
          whisper(840, 2780, castTime, 0.35, castTime * 0.74)
          growl(f * 0.67, f, 0.23, 0.096, 0.04)
          string(f, f * 1.72, castTime * 0.76, 0.117, castTime * 0.43, castTime * 0.21)
        } else {
          whisper(370 * k, 1850, castTime, 0.26, castTime * 0.66)
          string(f * 0.78, f * 1.54, castTime, 0.104, castTime * 0.56)
          tone(f * 1.21, f * 2.32, castTime, 0.048, castTime * 0.69)
        }
        break
      case 'dash':
        if (kind === 'boar') {
          growl(f * 1.64, f * 0.54, 1.08, 0.25, 0.13)
          rush(1380, 208, 0.93, 0.59, 0.09)
          for (let i = 0; i < 4; i++) {
            const delay = 0.018 + i * 0.167
            wood(177 * k, 51, 0.23, 0.19, 0.008, delay)
            rush(953 * k, 176, 0.19, 0.32, 0.009, delay)
          }
        } else {
          string(f * 1.94, f * 0.39, 0.57, 0.117, 0.028)
          tone(f * 1.93, f * 0.41, 0.62, 0.067, 0.035)
          whisper(1510, 4530, 0.42, 0.23, 0.068)
          rush(2680, 154, 0.72, 0.37, 0.084)
        }
        break
      case 'shatter':
        if (kind === 'boar') {
          rush(1490, 159, 0.53, 0.54)
          wood(165, 34, 0.5, 0.26)
          growl(120, 47, 0.43, 0.119, 0.033)
        } else if (kind === 'fox') {
          rush(1870 * k, 378, 0.32, 0.34)
          string(f, f * 0.52, 0.47, 0.075)
        } else {
          rush(3240 * k, 360, 0.2, 0.128)
          tone(f * 1.95, f, 0.2, 0.043)
        }
        break
      case 'bloom':
        rush(2300, 172, 0.74, 0.42, 0.01)
        tone(158, 42, 0.64, 0.25, 0.029)
        whisper(520, 3110, 0.36, 0.21, 0.06)
        if (kind === 'druid') growl(f * 1.68, f * 0.64, 0.87, 0.14, 0.07)
        else string(f * 1.3, f * 0.31, 0.74, 0.107)
        break
      case 'surge':
        whisper(350, 3600, 0.7, 0.21, 0.13)
        for (const [i, step] of [19, 24, 31].entries()) {
          const h = hz(step)
          string(h, h * 1.005, 1.28, 0.091, 0.01, 0.1 * (i + 1))
        }
        break
      case 'attack':
        if (kind === 'hare') {
          rush(850 * k, 117, 0.62, 0.54, 0.024)
          wood(f, 43, 0.4, 0.18)
          rush(3920, 710, 0.18, 0.105, 0.032, 0.05)
        } else if (kind === 'squirrel') {
          whisper(4800, 1800, 0.56, 0.32)
          for (let i = 0; i < 3; i++) tone(f * (i + 1), f * (i + 1) * 0.65, 0.34, 0.07, 0.002, i * 0.035)
        } else if (kind === 'owl') {
          rush(3440, 242, 0.24, 0.32)
          rush(2480, 260, 0.3, 0.24, 0.003, 0.071)
          wood(f * 1.6, 90, 0.32, 0.112)
        } else if (kind === 'moth') {
          // A soft flutter with the three tones of the splitting spell.
          rush(3640, 1120, 0.49, 0.26, 0.041)
          whisper(2530, 7370, 0.72, 0.22, 0.137)
          for (const [i, ratio] of [1, 1.5, 2].entries()) {
            tone(f * ratio, f * ratio * 0.91, 0.78, 0.061, 0.019, i * 0.052)
          }
        } else if (kind === 'stag') {
          for (let i = 0; i < 3; i++) {
            wood(f * rand(1.3, 3.1), 81, 0.17, 0.14, 0.002, i * 0.066)
            rush(1140 * k, 226, 0.22, 0.28, 0.004, i * 0.066)
          }
        } else {
          rush(1000, 85, 0.85, 0.42, 0.021)
          for (const spread of [1, 1.506, 2.01]) wood(f * 2.7 * spread, f * spread * 0.7, 0.83, 0.12, 0.013)
        }
        break
      case 'hurt':
        rush(1430, 90, 0.5, 0.5)
        wood(197, 50, 0.58, 0.27)
        tone(117, 42, 0.63, 0.2, 0.04)
        break
      case 'heal':
        whisper(600, 3500, 0.8, 0.12, 0.16)
        bell(hz(19), 0, 0.1)
        bell(hz(24), 0.104, 0.076)
        break
      case 'gate':
        rush(243, 88, 2.8, 0.43, 0.23)
        wood(95, 44, 2.3, 0.17, 0.15)
        ;[0, 7, 12, 19].forEach((step, i) => bell(hz(step), 0.13 * i, 0.085, 3))
        break
      case 'checkpoint':
        bell(hz(12), 0, 0.08)
        bell(hz(15), 0.12, 0.075)
        bell(hz(7), 0.33, 0.08, 2.3)
        break
      case 'death':
      case 'victory':
        danger = -1
        following.length = 0
        tension.gain.setTargetAtTime(0, now, 0.33)
        bass.gain.setTargetAtTime(0, now, 0.74)
        nextNote = now + 3
        if (event === 'victory') {
          ;[0, 7, 12, 16, 19, 26, 24].forEach((step, i) => {
            bell(hz(step), i * 0.23, 0.09, 3.7)
            tone(hz(step - 12), hz(step - 12), 4, 0.068, 0.57, i * 0.23)
          })
        } else {
          rush(386, 58, 2.66, 0.4, 0.2)
          tone(140, 39, 2.7, 0.25, 0.13)
          wood(293, 120, 2.84, 0.088, 0.42)
          bell(hz(15), 0.58, 0.04, 2.5)
        }
        break
    }
  }

  // The clearing's melody and the lower, faster answer under combat
  // share a D pedal. The closing two clearings borrow a flattened second.
  const score = [
    { bass: 0, melody: [12, 19, 15, 14, 7, 10, 14, 12], answer: [0, 7, 12, 7, 3, 10, 7, 3] },
    { bass: 3, melody: [24, 22, 19, 15, 19, 22, 15, 12], answer: [3, 7, 10, 14, 12, 7, 10, 7] },
    { bass: -2, melody: [7, 14, 15, 19, 17, 15, 10, 7], answer: [0, 10, 7, 14, 10, 5, 3, 7] },
    { bass: 1, melody: [13, 12, 7, 3, 7, 13, 10, 7], answer: [0, 7, 1, 7, 12, 10, 7, 3] },
    { bass: -5, melody: [12, 13, 7, 3, 1, 7, 1, 0], answer: [0, 7, 1, 0, 7, 3, 1, 7] },
  ]
  function music(now, song) {
    // Schedule just ahead of the display frame on the audio clock.
    // Preserve the beat at low render rates without replaying missed notes.
    const eighth = 0.344 - 0.014 * region
    if (now + 0.056 >= nextNote) {
      const { bell, string } = voice(rand(-0.45, 0.45), 1 - danger * 0.71, mix, Math.max(0, nextNote - now))
      const f = hz(song.melody[note])
      bell(f, 0, 0.038, 3.2)
      string(f * 0.501, f * 0.499, 3.65, 0.031, 0.58)
      nextNote = Math.max(now, nextNote) + eighth * [3, 2, 1, 4, 3, 2, 1, 4][note]
      if (++note >= song.melody.length) {
        note = 0
        nextNote += rand(6, 11)
      }
    }
    if (!danger || now + 0.056 < nextPulse) return
    const hit = pulse % 8
    const strong = hit === 0 || hit === 3 || hit === 6
    if (strong || (danger >= 0.5 && hit % 2 === 0) || danger >= 0.8) {
      const pan = pulse % 2 ? 0.24 : -0.21
      const { tone, string, rush } = voice(pan, danger, mix, Math.max(0, nextPulse - now))
      const f = hz(song.answer[(pulse + (pulse >= 8 ? 4 : 0)) % 8])
      string(f * 1.006, f, strong ? 0.93 : 0.49, strong ? 0.081 : 0.046, 0.024)
      if (strong) {
        tone(hit ? 141 : 113, 55, 0.49, hit ? 0.061 : 0.103, 0.017)
        rush(480, 98, 0.36, 0.139, 0.013)
      }
    }
    pulse = (pulse + 1) % 16
    nextPulse = Math.max(now, nextPulse) + eighth
  }

  function update(dt, zone, move, threat, hp, step) {
    if (!awake || ctx.state !== 'running') return
    const now = ctx.currentTime
    track(now)
    const song = score[zone] || score[0]
    if (region !== zone) {
      region = zone
      pedal.frequency.setTargetAtTime(hz(song.bass), now, 0.42)
      nextNote = now + 1.2
      note = pulse = 0
    }
    const intensity = Math.round(clamp(threat, 0, 1) * 10) / 10
    if (danger !== intensity) {
      if (danger <= 0) {
        pulse = 0
        nextPulse = now + 0.04
      }
      danger = intensity
      tension.gain.setTargetAtTime(danger * 0.038, now, 0.52)
      bass.gain.setTargetAtTime(0.03 + danger * 0.011, now, 0.68)
    }
    // Two footfalls per full cycle of the hand. Stopping partway through
    // a stride no longer resets the next footstep or plays one on the spot.
    stride = step ?? stride + dt * 10.6 * move
    const contact = Math.floor((stride + 0.64) / Math.PI)
    if (contact > foot && move > 0.1) {
      const { tone, rush, whisper } = voice(contact % 2 ? -0.16 : 0.16, 0.32 + move * 0.68)
      const ground = [1, 1.42, 0.78, 1.21, 0.91][zone] ?? 1
      tone(rand(114, 131), 56, 0.17, 0.064, 0.014)
      rush(rand(210, 302), 75, 0.24, 0.32, 0.009)
      rush(rand(1080, 2090) * ground, 481, 0.22, 0.092, 0.008, 0.017)
      whisper(rand(2900, 4900) * ground, 2600, 0.17, 0.053, 0.01, rand(0.05, 0.094))
    }
    foot = contact
    if (now >= nextBeat && hp > 0 && hp < 33) {
      const { tone } = voice(0, 1 - hp / 54)
      tone(128, 62, 0.26, 0.17, 0.025)
      tone(108, 61, 0.24, 0.14, 0.021, 0.18)
      nextBeat = now + 0.67 + hp * 0.009
    }
    music(now, song)
    if (now >= nextCall) {
      const { tone, whisper } = voice(Math.random() < 0.5 ? -0.75 : 0.75, 1 - danger * 0.81)
      if (Math.random() < 0.56) {
        const f = rand(360, 490)
        tone(f, f * 0.88, 0.57, 0.032, 0.096)
        tone(f * 0.85, f * 0.73, 1.13, 0.036, 0.17, 0.48)
        whisper(f, f * 0.77, 1.12, 0.07, 0.25, 0.43)
      } else {
        const f = rand(3800, 4750)
        for (let i = 0; i < 5; i++) whisper(f, f * 1.06, 0.112, 0.019, 0.028, i * 0.142)
      }
      nextCall = now + rand(5, 13)
    }
  }

  window.forestAudio = { start, pause, play, update }
})()
