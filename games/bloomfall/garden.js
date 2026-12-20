'use strict'
// Build a ledge at local y=0. All the hard edges line up with the exact
// take-off and landing coordinates in kingdom.js.
function garden(f, root) {
  const rand = random(world.seed + 1397 * (f.id + 1)),
    b = biomes[regions[f.area].bio]
  const m = new Batch(rand),
    light = new Batch(rand),
    w = f.w,
    half = w / 2
  const shadeStone = mix(0x29354f, b.stone, 0.13)
  const ivy = mix(b.leaf, 0x11666a, 0.34),
    moss = mix(b.grass, 0xbad954, f.area === 2 ? 0.09 : 0.27)
  const petal = () => (rand() < 0.33 ? 0xfff4ce : rand() < 0.6 ? b.flower : 0xffbd42)
  function plant(x, z, s, color) {
    m.rod(ivy, x, 0, z, x, s, z, s * 0.045, 4)
    for (const n of [-1, 1]) {
      m.put('gem', b.leaf, x + s * n * 0.19, s * 0.32, z, s * 0.13, s * 0.32, 0.05, 0, 0, -n * 0.73)
    }
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5
      m.put(
        'gem',
        color,
        x - s * sin(a) * 0.233,
        s + cos(a) * s * 0.233,
        z,
        s * 0.18,
        s * 0.24,
        s * 0.105,
        0.33,
        0,
        a,
      )
    }
    m.rock(0xffde5d, x, s, z + s * 0.085, s * 0.16, s * 0.16, s * 0.13)
  }
  function tendril(x, y, z, length) {
    const n = Math.round(length * 6),
      a = rand() * 5
    let x0 = x
    for (let i = 0; i < n; i++) {
      const Y = y - i * 0.165,
        X = x + sin(i * 0.65 + a) * 0.09,
        d = i % 2 ? 1 : -1
      m.rod(ivy, x0, Y + 0.18, z, X, Y, z, 0.025, 4)
      m.put(
        'gem',
        mix(ivy, b.grass, rand() * 0.58),
        X + d * 0.084,
        Y,
        z,
        0.107,
        0.192,
        0.067,
        0.16,
        0,
        d * 0.65,
      )
      if (rand() < 0.19 || i === n - 1) m.put('gem', petal(), X, Y - 0.125, z + 0.04, 0.079, 0.128, 0.074)
      x0 = X
    }
  }
  const thick = 32
  const depth = f.thin ? 1.72 : 3.75,
    front = f.thin ? 0.73 : 1.49
  if (f.thin) {
    m.box(0x895148, 0, -0.29, -0.14, w, 0.47, 1.65)
    for (const dir of [-1, 1]) {
      m.rod(0x6d3944, 0, -0.77, 0.14, dir * half, -0.18, 0.07, 0.28, 7, true)
      m.rod(0x74474a, dir * (half - 0.64), -0.35, -0.27, dir * (half + 0.26), 0.42, -0.31, 0.177, 6, true)
      m.rock(b.tree, dir * (half + 0.1), 0.25, -0.3, 0.35, 0.33, 0.32)
      tendril(dir * (half - 0.35), -0.12, front, 0.64 + rand() * 0.69)
    }
    m.put('gem', brass, 0, -0.54, 0.58, 0.31, 0.47, 0.25)
    light.put('gem', 0x9ffff1, 0, -0.55, 0.78, 0.148, 0.27, 0.08)
  } else if (f.deck) {
    // Both sides of a gallery are visible from the shafts. Keep the
    // silhouette shallow and the landing rim continuous.
    const n = Math.ceil(w / 1.33)
    m.box(shadeStone, 0, -0.5, -0.36, w - 0.18, 0.74, 3.23)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n - half
      m.box(mix(b.stone, 0x596275, rand() * 0.32 + 0.36), x, -0.43, -0.24, w / n - 0.024, 0.44, depth)
      m.box(0x46516a, x, -0.74, 1.29, w / n - 0.021, 0.19, 0.69)
      for (let j = 0; j < 2; j++) {
        const q = x + ((rand() - 0.5) * w) / n
        m.rock(mix(ivy, moss, rand() * 0.71), q, -0.17, 1.56, 0.29, 0.24, 0.29)
        if (rand() < 0.45) tendril(q, -0.28, 1.74, 0.34 + rand() * 1.34)
      }
    }
    const spans = Math.max(1, Math.round(w / 5.7))
    for (let j = 0; j < spans; j++) {
      const x = ((j + 0.5) * w) / spans - half
      for (const d of [-1, 1]) {
        m.rod(0x653f46, x, -0.88, 0.49, x + d * 0.81, -0.59, 0.48, 0.15)
        m.rod(0xffc767, x, -0.97, 1.45, x + d * 0.21, -0.76, 1.45, 0.039, 5)
      }
      if (w > 5) {
        m.rod(wood, x, -0.78, -0.57, x, -1.37, -0.57, 0.028)
        m.drum(6, 0x875041, x, -1.36, -0.57, 0.165, 0.13)
        light.put('gem', 0xffe69b, x, -1.62, -0.57, 0.15, 0.34, 0.15)
        glow(root, x, -1.62, -0.33, 1.97, 0xff983d, 0.76)
      }
    }
  } else {
    m.box(0x273049, 0, -thick / 2 - 0.35, -0.51, w, thick, depth - 0.15)
    for (let row = 0; row < 12; row++) {
      const y = -1.08 - row * 0.96,
        count = Math.ceil(w / 1.52)
      let x = -half
      for (let j = 0; j < count; j++) {
        const to = j === count - 1 ? half : ((j + 1 + (row % 2 ? -0.31 : 0.1)) * w) / count - half
        const c = shade(shadeStone, (0.97 + rand() * 0.64) * Math.max(0.55, 1.21 - row * 0.107))
        m.put(
          'box',
          c,
          (to + x) / 2,
          y,
          front - 0.36 + rand() * 0.071,
          to - x - 0.025,
          0.937,
          0.63,
          0,
          0.012 * (rand() - 0.5),
          0,
          0.09,
        )
        x = to
      }
    }
    for (let i = 0; i < w / 4; i++) {
      const x = ((i + 0.5) * w) / Math.ceil(w / 4) - half
      m.box(0x343853, x, -16.86, 1.47, 0.76, 32, 0.32)
      m.box(0x555872, x, -1.05, 1.54, 0.96, 0.34, 0.35)
      m.box(0x826260, x, -1.29, 1.56, 0.81, 0.108, 0.35)
      m.put('gem', 0x9f755e, x, -1.97, 1.64, 0.28, 0.54, 0.07)
      m.put('gem', 0x2a394f, x, -1.97, 1.68, 0.222, 0.438, 0.067)
      m.put('gem', 0x59bbad, x, -1.97, 1.735, 0.114, 0.246, 0.05)
      m.box(0x242d48, x, -11.9, 1.645, 0.46, 18, 0.06)
      m.put('gem', 0x242d48, x, -2.91, 1.647, 0.23, 0.31, 0.032)
    }
    // Chipped limestone under the turf, with an irregular curtain of ivy.
    const n = Math.ceil(w / 1.23)
    for (let j = 0; j < n; j++) {
      const x = ((j + 0.5) * w) / n - half
      m.box(mix(b.stone, 0x596275, rand() * 0.35 + 0.28), x, -0.415, -0.24, w / n - 0.025, 0.45, depth)
      m.box(shadeStone, x, -0.682, 1.42, w / n, 0.127, 0.44)
      for (let k = 0; k < 3; k++) {
        const X = x + ((rand() - 0.5) * w) / n
        m.rock(
          mix(ivy, moss, rand() * 0.65),
          X,
          -0.21,
          1.558,
          0.19 + rand() * 0.27,
          0.16 + rand() * 0.22,
          0.245,
        )
        if (rand() < 0.37) tendril(X, -0.28, 1.83, 0.52 + rand() ** 2 * 2.52)
      }
    }
  }
  m.box(moss, 0, -0.124, front - depth / 2, w, 0.254, depth)
  // Two strips of small facets suggest blades and paving without creating
  // extra edges in the walking lane.
  for (let i = 0; i < w * (f.below ? 6 : f.thin ? 8 : 19); i++) {
    const x = (rand() - 0.5) * w,
      z = front - rand() * depth
    if (Math.abs(z) < 0.55) {
      m.put(
        'd6',
        mix(moss, b.trail, 0.31 + rand() * 0.61),
        x,
        0.012,
        z,
        0.18 + rand() * 0.25,
        0.014,
        0.135 + rand() * 0.2,
        0,
        rand(),
      )
    } else {
      const color = mix(ivy, moss, rand()),
        h = 0.089 + rand() * 0.215
      for (let k = -1; k < 2; k++) {
        m.tri(shade(color, 0.9 + rand() * 0.6), x - 0.08, 0, z, x + 0.066, 0, z, x + k * 0.18, h, z + 0.088)
      }
      if (rand() < 0.107) plant(x, z, (z < 0 ? 0.31 : 0.16) + rand() * 0.235, petal())
    }
  }
  function grove(x, z, size, kind, y = 0) {
    // Recess the crown while preserving the apparent position of its base.
    const inset = Math.max(0, 3.9 * size + z + 0.35)
    const o = group(root, x, y - inset * Math.tan(pitch), z - inset)
    o.scale.setScalar(size)
    if (['cherry', 'pine'].includes(kind)) tree(o, b, kind, rand)
    else groveModel(o, b, kind, rand)
    shadow(root, x, z, size * 4.5, 2, 0.024)
  }
  function prop(kind, x, z, size = 1) {
    const o = group(root, x, 0, z)
    decorate(
      o,
      {
        seed: f.id,
        id: 0,
        bio: regions[f.area].bio,
        x: 0,
        z: 0,
        dir: -Math.PI / 2,
        props: [{ x: 0, z: 0, kind, size }],
      },
      [],
    )
  }
  const treeKind = ['cherry', 'cherry', 'icepine', 'palm', 'willow', 'liana'][f.area]
  // The branch climbs thread through the tall, open galleries of the keep.
  // Recess the masonry so its sills can't be mistaken for landing surfaces.
  const approach = f.area === 5 && f.kind === 'spire' && f.x < world.dens[5].x
  if ((f.kind === 'fork' && f.area >= 3) || f.kind === 'portal' || approach) {
    const side = world.dens[f.area].dir
    const middle = f.kind === 'fork' ? -side * 8.5 : 0
    const z = -6.8,
      h = f.kind === 'fork' ? 8.65 : 5.2
    const stone = mix(b.stone, 0x544d79, 0.65)
    const cloth = [0xbe3e53, 0x2a667c, 0x953e66][f.area - 3]
    for (const sign of [-1, 1]) {
      const x = middle + sign * 6.46
      m.drum(8, stone, x, h - 12, z, 1.05, 24)
      m.drum(8, shade(stone, 0.69), x, h - 12, z + 0.86, 0.46, 24)
      for (let j = 0; j < 3; j++) {
        const y = h - j * 5.8
        m.box(stone, x, y, z, 2.45, 0.46, 2.73)
        m.box(0xd19a6c, x, y - 0.27, z, 2.28, 0.11, 2.58)
      }
      const x0 = x - sign * 1.61
      m.rod(0x9d7359, x, h + 0.53, z, x0 - sign, h + 0.53, z, 0.08)
      m.box(cloth, x0, h - 1.02, z, 1.24, 3.08, 0.1)
      m.tri(cloth, x0 - 0.62, h - 2.56, z, x0, h - 3.27, z, x0 + 0.62, h - 2.56, z)
      m.put('gem', brass, x0, h - 1.69, z + 0.09, 0.37, 0.67, 0.035)
      m.put('gem', cloth, x0, h - 1.69, z + 0.13, 0.193, 0.412, 0.035)
    }
    for (let j = 0; j < 25; j++) {
      const a = ((j + 0.5) * Math.PI) / 25
      const x = middle + cos(a) * 6.46,
        y = h + sin(a) * 6.46
      m.box(shade(stone, 0.85 + rand() * 0.28), x, y, z, 1.86, 0.92, 1.78, 0, 0, a)
      m.box(0xe4b581, x, y, z + 0.92, 0.139, 0.84, 0.091, 0, 0, a)
      if (j % 6 === 0) light.put('gem', 0xffe5a2, x, y, z + 1.08, 0.18, 0.47, 0.12, 0, 0, a - 1.57)
    }
  }
  if (f.kind === 'cellar') {
    if (f.below) vault(m, light, root, f, rand)
    if (w > 7) prop(rand() < 0.47 ? 'lamp' : 'crystal', (rand() - 0.5) * w * 0.63, -1.32, 0.69)
  } else if (f.kind === 'haven' || f.kind === 'portal') {
    const d = world.dens[f.area]
    const x = f.kind === 'portal' ? 0 : d.arch - f.x
    prop('arch', x, -1.45, f.area ? 0.9 : 0.86)
    if (!f.area) {
      grove(-5.1, -1.86, 1.74, 'cherry', -0.11)
      grove(-5.84, -1.33, 0.92, 'pine')
      prop('crystal', -3.72, -0.66, 0.74)
      prop('lamp', 5.57, -1.09, 0.78)
    } else {
      grove(-d.dir * (half - 0.69), -1.8, 1.09, treeKind)
      prop('lamp', d.dir * (half - 0.78), -1.15, 0.8)
    }
  } else if (f.kind === 'berry') {
    grove(1.33, -1.99, 0.67, 'pine')
    prop('crystal', -1.55, -1.12, 0.53)
  } else if (f.kind === 'fork') {
    grove(1.93 * world.dens[f.area].dir, -2, 1.31, treeKind)
    prop('lamp', 0, -1.16, 0.84)
  } else if (f.kind === 'gate' || f.kind === 'spire') {
    prop('pillar', -half + 0.86, -1.35, 1.28)
    prop('pillar', half - 0.86, -1.35, 0.85)
  } else if (f.kind === 'stone') {
    if (rand() < 0.67) grove((rand() - 0.5) * w * 0.64, -1.84, 0.66 + rand() * 0.34, treeKind)
    else prop('crystal', 0.72, -1.38, 0.81)
  } else if (f.kind === 'thorns') {
    grove(half - 0.73, -1.99, 1.29, treeKind)
    prop('pillar', -half + 1.04, -1.62, 0.75)
  }
  if (!f.thin) {
    for (let i = 0; i < w * 1.6; i++) {
      const x = (rand() - 0.5) * (w - 0.34),
        s = rand() * 0.36 + 0.22
      m.rock(mix(ivy, b.leaf, rand()), x, s * 0.25, -1.84, s * 1.4, s, s, 0)
      if (rand() < 0.5) plant(x, -1.39, s + 0.28, petal())
    }
  }
  m.mesh(root)
  light.mesh(root, unlit)
}

// In the old passages the sky gives way to deep blue masonry. The arches
// follow the height of the roof instead of repeating at the same horizon.
function vault(m, light, root, f, rand) {
  const { w } = f,
    z = -5.4,
    h = Math.max(4.4, f.roof - f.y - 3.18)
  const base = f.area === 1 ? 0x443347 : 0x243451
  const edge = f.area === 1 ? 0x734957 : 0x42546c
  const sun = f.area === 2 || f.area === 4 ? 0x72dbef : 0xffc674
  m.box(base, 0, h / 2 - 2, z - 0.8, w + 0.03, h + 4, 1.4)
  m.box(edge, 0, h - 0.24, z, w + 0.02, 0.44, 0.4)
  const n = Math.max(1, Math.floor(w / 4.7))
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n - w / 2,
      r = (w / n) * 0.49
    m.box(shade(base, 0.55), x, h / 2 - 1.6, z, w / n - 0.72, h - 0.25, 0.18)
    m.box(edge, x - r, h * 0.5 - 1.5, z + 0.4, 0.57, h + 3, 0.72)
    m.box(0x9b7369, x - r, h - 2.6, z + 0.46, 0.77, 0.16, 0.88)
    for (let k = 0; k < 11; k++) {
      const t = ((k + 0.5) * Math.PI) / 11
      m.box(
        shade(edge, 0.82 + rand() * 0.33),
        x + cos(t) * r,
        h - 2.56 + sin(t) * 2.12,
        z + 0.35,
        0.63,
        r * 0.346,
        0.78,
        0,
        0,
        t,
      )
    }
    for (let top = h - 3.5; top > 0.6; top -= 5.9) {
      m.box(0x192139, x, top - 0.78, z + 0.33, 1.48, 2.77, 0.3)
      m.put('gem', 0x192139, x, top + 0.55, z + 0.33, 1.07, 1.04, 0.15)
      for (let j = -1; j < 2; j++) {
        const a = top - Math.abs(j) * 0.46
        light.box(shade(sun, 0.41), x + j * 0.36, a - 0.39, z + 0.52, 0.264, 1.64, 0.08)
        light.put('gem', sun, x + j * 0.36, a + 0.39, z + 0.52, 0.133, 0.39, 0.055)
      }
      glow(root, x, top - 0.28, z + 0.66, 4.26, sun, 0.32)
    }
    for (let k = 0; k < 5; k++) {
      const X = x - r + rand() * 0.55
      m.rock(0x326660, X, h, z + 0.35, 0.46, 0.217, 0.34)
      m.put('gem', 0x378476, X, h - 0.4, z + 0.68, 0.14, rand() * 0.92 + 0.32, 0.11)
    }
  }
}
