'use strict'
function makePool(p, root, rand) {
  const b = new Batch(rand),
    foam = new Batch(rand),
    w = p.w
  const colors = p.lava
    ? [0xffefa0, 0xffae2b, 0xff5d18, 0xe82c25, 0x9a1e36, 0x541e39, 0x291e36]
    : [0xd4fff3, 0x53eadf, 0x33bad8, 0x267dba, 0x434d88, 0x272d59]
  // The cut face shares its hot lip with the top. Larger facets cool
  // into wine-coloured cracks below the narrow band of flowing magma.
  const bands = p.lava
    ? [0, -0.08, -0.24, -0.54, -1.01, -1.65, -2.63, -38]
    : [0, -0.12, -0.28, -0.73, -1.32, -2.35, -38]
  const n = Math.ceil(w / 0.39)
  let prev
  for (let k = 0; k <= n; k++) {
    const x = w * (k / n - 0.5)
    const row = bands.map((y) => [
      x + (k && k < n && y ? (rand() - 0.5) * 0.21 : 0),
      y * (0.79 + rand() * 0.42),
      1.65,
    ])
    if (k)
      for (let i = 0; i < bands.length - 1; i++) {
        const col = colors[i],
          next = colors[Math.min(i + 1, colors.length - 1)]
        const [l, r] = rand() < 0.5 ? [row, prev] : [prev, row]
        b.tri(mix(col, next, rand() * 0.5), ...l[i], ...r[i], ...r[i + 1])
        b.tri(mix(col, next, 0.38 + rand() * 0.62), ...l[i], ...r[i + 1], ...l[i + 1])
      }
    prev = row
  }
  // Match the lip's subdivisions so the surface undulates with the
  // floating crust instead of cutting through it at wave crests.
  for (let i = 0; i < n; ++i) {
    const x = w * (i / n - 0.5),
      end = w * ((i + 1) / n - 0.5)
    for (let j = 0; j < 5; j++) {
      const z = 1.65 - j * 0.84,
        back = z - 0.84
      const color = p.lava ? mix(colors[1], colors[2], 0.21 + 0.14 * sin(i + j)) : colors[1]
      b.tri(color, x, 0, z, end, 0, z, x, 0, back)
      b.tri(color, end, 0, z, end, 0, back, x, 0, back)
    }
  }
  if (p.lava) {
    // Thin drifting plates with incandescent seams. Keep them flat and
    // small so they never read as stepping stones.
    for (let j = 0; j < 5; j++) {
      let x = -w / 2 + rand() * 0.44
      while (x < w / 2 - 0.11) {
        const rx = Math.min(0.13 + rand() * 0.58, (w / 2 - x) * 0.49)
        const z = -2.08 + j * 0.77 + (rand() - 0.5) * 0.47
        const rz = 0.115 + rand() * 0.38
        const crust = mix(0x751d37, 0xff4815, rand())
        const turn = rand() * 0.78 - 0.39
        x += rx
        foam.put('d6', 0xffe953, x, 0.01, z, rx * 1.17, 0.016, rz * 1.15, 0, turn)
        foam.put('d6', 0xff5b13, x, 0.02, z, rx, 0.016, rz, 0, turn)
        foam.put('d6', crust, x, 0.036, z, rx * 0.81, 0.022, rz * 0.68, 0, turn, 0, 0.44)
        x += rx + rand() * 0.34
      }
    }
  }
  for (let i = 0; i < 6 * w; i++) {
    const x = (rand() - 0.5) * Math.max(0, w - 0.66),
      z = rand() * 3.95 - 2.49
    foam.put(
      'd6',
      colors[rand() < 0.77 ? 0 : 2],
      x,
      0.054,
      z,
      rand() * 0.26 + 0.05,
      0.012,
      0.04 + rand() * 0.09,
    )
  }
  const bubbles = []
  if (p.lava) {
    for (const sign of [-1, 1]) {
      // Local warmth on the masonry, without adding scene lights.
      const bank = glow(root, sign * w * 0.49, 0.4, 2.08, 1, 0xff681b, 0.39)
      bank.scale.set(2.4, 3.6, 1)
      for (let j = 0; j < 6; j++) {
        const r = 0.08 + rand() * 0.16
        b.rock(0x57233b, sign * (w / 2 - 0.041), 0.025, j * 0.69 - 2.2, r, r * 0.85, r * 1.69)
      }
    }
    for (let i = 0; i < Math.ceil(w / 1.5); i++) {
      const shell = new Batch(rand)
      shell.put('i1', 0xff7428, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0.47)
      shell.put('i0', 0xffeb91, -0.3, 0.66, 0.59, 0.35, 0.21, 0.31)
      const bubble = shell.mesh(root, unlit)
      bubble.position.set((rand() - 0.5) * (w - 0.66), 0, rand() * 3.2 - 1.95)
      bubbles.push({ bubble, phase: rand(), speed: 0.45 + rand() * 0.32, radius: 0.12 + rand() * 0.102 })
    }
  }
  // Both layers use the same low-amplitude wave, so the glowing lip
  // follows the surface without visually moving the collision line.
  const liquid = unlit.clone()
  const phase = { value: 0 }
  liquid.onBeforeCompile = (shader) => {
    shader.uniforms.flow = phase
    shader.vertexShader =
      'uniform float flow;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
       float wave = 0.044 * sin(3.1 * position.x - flow + 0.42 * position.z)
                  + 0.021 * sin(5.2 * position.x + 1.32 * flow - 0.83 * position.z);
       transformed.y += wave * smoothstep(-1.3, 0.0, position.y);`,
      )
  }
  const moving = foam.mesh(root, liquid)
  b.mesh(root, liquid)
  const glowLight = glow(root, 0, 0.08, 1.74, 1, p.lava ? 0xff8124 : colors[1], 0.4)
  glowLight.scale.set(w * 1.8, 3.5, 1)
  return (t) => {
    const wave = t * 1.95 + p.x
    phase.value = wave
    moving.position.set(sin(wave) * 0.11, 0.028 + 0.007 * sin(wave * 1.8), 0.12 * cos(wave * 0.73))
    glowLight.material.opacity = 0.29 + 0.081 * sin(wave * 1.8)
    for (const { bubble, phase, speed, radius } of bubbles) {
      const age = (phase + t * speed) % 1
      // Swell, then break into a little bead and fall back under the surface.
      const pop = clamp((age - 0.57) / 0.31)
      const r = radius * smooth(age / 0.55) * (1 - 0.71 * smooth(pop * 5))
      bubble.visible = age < 0.88
      bubble.scale.set(r, r * (0.72 + pop), r)
      bubble.position.y = 0.059 + 2.42 * pop * (1 - pop)
    }
  }
}

function makeTrap(h, root, rand) {
  const b = new Batch(rand),
    light = new Batch(rand)
  const bark = 0x5d3746,
    rind = 0x9a5355,
    tip = 0xffead2
  function tooth(batch, x, y, z, dx, dy, r) {
    batch.rod(0x802945, x, y, z, x + dx * 0.43, y + dy * 0.39, z, r, 6)
    batch.rod(0xf24a50, x + dx * 0.34, y + dy * 0.3, z, x + dx, y + dy, z, r * 1.08, 6, true)
    batch.rod(tip, x + dx * 0.58, y + dy * 0.56, z, x + dx * 1.08, y + dy * 1.05, z, r * 0.73, 6, true)
  }
  if (h.kind === 'thorns') {
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.425
      b.rock(bark, x, 0.06, 0, 0.34, 0.225, 0.51)
      tooth(b, x, 0.073, 0, -x * 0.105, i % 2 ? 0.74 : 0.88, 0.193)
      tooth(b, x, 0.045, 0.37, x * 0.08, 0.47, 0.127)
      light.put('gem', 0xff6859, x, 0.14, 0.537, 0.06, 0.09, 0.05)
    }
  }
  if (h.kind === 'swing') {
    const swing = group(root, 0, 5.29, 0)
    // An old bell arch, with a thorn pod swinging from its axle.
    for (const s of [-1, 1]) {
      const x = 4.94 * s
      b.box(0x75647a, x, 2.55, -1.93, 0.68, 5.1, 0.78)
      for (let i = 0; i < 5; i++) {
        b.box(i % 2 ? 0xb5a7a5 : 0x92899a, x, 0.65 + i, -1.96, 0.78, 0.98, 0.84)
        b.rock(0x528474, x + rand() - 0.5, 5.8, -1, 0.57, 0.41, 0.49)
      }
      b.rod(wood, x, 3.1, -1.87, x * 0.53, 5.46, -1.22, 0.205)
      b.box(brass, x, 4.97, -1.89, 0.89, 0.17, 0.89)
      b.box(0x48566a, x, 0.21, -1.89, 1.04, 0.42, 0.94)
    }
    b.box(wood, 0, 5.47, -1.48, 11.39, 0.45, 1.33)
    b.box(0xecaf53, 0, 5.52, -0.75, 11.27, 0.097, 0.09)
    b.rod(0x344055, 0, 5.29, -1.65, 0, 5.29, 0.44, 0.39, 9)
    b.rod(brass, 0, 5.29, 0.44, 0, 5.29, 0.6, 0.215, 8)
    const m = new Batch(rand)
    m.rod(0x392740, 0, 0, 0, 0, -4.41, 0, 0.076)
    for (let k = 1; k < 15; k++)
      m.put('gem', k % 2 ? 0xa28462 : 0xe9aa58, 0, -k * 0.269, 0, 0.118, 0.196, 0.107)
    m.rock(0x5f304b, 0, -4.4, 0, 0.67, 0.69, 0.66, 1)
    for (let j = 0; j < 11; j++) {
      const a = (j * TAU) / 11
      tooth(m, 0.51 * cos(a), -4.4 + 0.51 * sin(a), 0, 0.43 * cos(a), 0.43 * sin(a), 0.134)
    }
    m.put('gem', 0xff653d, 0, -4.4, 0.56, 0.33, 0.424, 0.2)
    m.put('gem', 0xffde81, 0, -4.4, 0.72, 0.16, 0.249, 0.07)
    m.mesh(swing)
    glow(swing, 0, -4.4, 0.83, 1.88, 0xff603a)
    b.mesh(root)
    return (t) => {
      swing.rotation.z = swingAt(h, t).a
    }
  }
  if (h.kind === 'maw') {
    // A Hollow Elder disguised as shelter. Its top teeth telegraph the
    // lethal headroom even before both halves begin to close.
    const top = group(root),
      bottom = group(root)
    const jaws = new Batch(rand),
      roots = new Batch(rand)
    b.put('d10', 0x3e2b43, 0, 3.6, -2.51, 3.83, 7.24, 1.67)
    for (let k = 0; k < 18; k++) {
      const x = (rand() - 0.5) * 7.26
      b.rod(k % 2 ? bark : 0x4b2d42, x, 0, -1.08, x * 0.81 + 0.39, 8.22 + rand() * 2.4, -1.62, 0.54, 6)
    }
    for (const d of [-1, 1]) {
      b.rod(rind, 2.25 * d, 4.16, -1.3, 5.44 * d, 7.16, -1.88, 0.63)
      b.rod(bark, 5.44 * d, 6.46, -1.88, 6.88 * d, 8.79, -1.68, 0.81, 6, true)
      b.rod(bark, 2.53 * d, 4.67, -1.35, 3.58 * d, 0.68, -1.35, 0.62)
      b.rod(wood, 3.1 * d, 1.65, -1.15, 5.55 * d, -0.15, -1, 0.61, 6, true)
      b.rock(0x261d36, 1.42 * d, 5.58, -0.45, 0.75, 0.53, 0.34)
      b.rod(rind, 0.5 * d, 5.83, 0, 2.66 * d, 6.5, -0.37, 0.32)
    }
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.51
      jaws.rock(i % 2 ? bark : 0x86424c, x, 4.7, -0.31, 0.64, 0.61, 0.82)
      tooth(jaws, x, 4.31, 0.04, -x * 0.05, -0.83 + rand() * 0.18, 0.24)
      tooth(roots, x, -0.91, 0, x * 0.04, 0.94, 0.197)
    }
    jaws.mesh(top)
    roots.mesh(bottom)
    b.mesh(root)
    const eyes = [-1, 1].map((s) => glow(root, s * 1.42, 5.5, 0.05, 2, 0xff743a))
    return (t) => {
      if (level.tamed) {
        top.visible = bottom.visible = false
        for (const eye of eyes) eye.visible = false
        return
      }
      const age = h.woke === undefined ? 50 : t - h.woke,
        bite = jawAt(age)
      top.position.y = -2.58 * bite + (age < 0.78 ? sin(age * 56) * 0.065 : 0)
      bottom.position.y = bite * 0.98
      for (const eye of eyes) {
        eye.scale.y = age < 1.6 ? 1.71 : 0.36
        eye.material.opacity = age < 1.6 ? 1 : 0.57
      }
    }
  }
  b.mesh(root)
  light.mesh(root, unlit)
}
