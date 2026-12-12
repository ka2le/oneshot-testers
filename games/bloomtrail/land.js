'use strict'
const stoneDark = 0x657081,
  brass = 0xf6b448,
  wood = 0x865446,
  lightStone = 0xe6ddbd

function terrain(area, r) {
  const rand = random(r.seed),
    pick = (arr) => arr[Math.floor(rand() * arr.length)]
  const b = biomes[r.bio],
    R = r.radius
  const base = new Batch(rand),
    floor = new Batch(rand),
    plants = new Batch(rand),
    water = new Batch(rand)
  const paths = r.paths.map((t) => [angle(r, t), dist(r, t)])
  const borders = r.edges.map((t) => [angle(r, t), biomes[t.bio]])
  function sample(x, z) {
    let trail = 99,
      other = b,
      blend = 0
    const radius = Math.hypot(x, z)
    for (const [a, d] of paths) {
      const f = clamp(x * cos(a) + z * sin(a), 0, d)
      trail = Math.min(trail, Math.hypot(x - cos(a) * f, z - sin(a) * f) + sin(x * 1.1 + z * 0.55) * 0.32)
    }
    for (const [a, bio] of borders) {
      const t = clamp((x * cos(a) + z * sin(a) - R * 0.51) * 0.165 + sin(z * 1.4 + x * 0.6) * 0.09)
      if (t > blend) {
        other = bio
        blend = t
      }
    }
    return { trail, blend, other, radius }
  }
  function turf(x, z) {
    const { trail, blend, other, radius } = sample(x, z)
    const v = (sin(x * 0.63 + z * 0.22) + sin(z * 0.95 - x * 0.32) + sin(x * 1.5 + z * 0.8)) * 0.06
    if (radius < 1.6) return shade(b.trail, 0.98)
    const edge = clamp((radius / R - 0.48) * 1.45 + v + 0.14 * rand())
    const green = mix(mix(b.grass, other.grass, blend), mix(b.edge, other.edge, blend), edge)
    const path = mix(b.trail, other.trail, blend)
    return shade(
      mix(green, path, clamp((1.91 - trail + v + rand() * 0.36) * 0.96)),
      0.91 + rand() * 0.16 + v * 0.45,
    )
  }
  // Uneven ground with a cut stone bank, shallow turquoise shelves and foam.
  const sides = 60,
    loops = 15
  let prev = []
  function band(cur, last, color) {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      for (const [a, b, c] of [
        [last[i], cur[i], cur[j]],
        [last[j], last[i], cur[j]],
      ]) {
        const col = color((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3)
        base.tri(col, ...a, ...c, ...b)
      }
    }
  }
  for (let k = 0; k <= loops; k++) {
    const ring = []
    for (let i = 0; i < sides; i++) {
      const a = (TAU * (i + 0.22 * (k % 2) + rand() * 0.22)) / sides
      const d = k ? (R * k) / loops + (rand() - 0.5) * (k === loops ? 0.72 : 0.39) : 0
      ring.push([d * cos(a), k < 3 ? 0 : -0.02 + rand() * 0.045, d * sin(a)])
    }
    if (k) band(ring, prev, turf)
    prev = ring
  }
  for (const [m, y, c] of [
    [1.008, -0.16, b.edge],
    [1.015, -0.61, 0x897d90],
    [1.07, -0.63, 0xacfff2],
    [1.17, -0.66, 0x66e1d8],
    [1.29, -0.68, 0x47cdd2],
  ]) {
    const next = prev.map(([x, _, z]) => {
      const d = (R * m + rand() * 0.29) / Math.hypot(x, z)
      return [x * d, y, z * d]
    })
    band(next, prev, () => shade(c, 0.78 + 0.29 * rand()))
    prev = next
  }
  for (let i = 0; i < 130; i++) {
    const a = rand() * TAU,
      d = R + rand() * 2.2,
      x = cos(a) * d,
      z = sin(a) * d
    if (i < 54) {
      if (borders.some(([angle]) => cos(a - angle) > 0.97)) continue
      const s = 0.2 + rand() * 0.71
      base.rock(shade(b.stone, 0.55 + rand() * 0.45), x, -0.45, z, s, s * 0.8, s * 0.85)
      if (i % 3) base.rock(b.edge, x, -0.15, z, s * 0.82, s * 0.53, s * 0.71)
    } else {
      const s = 0.11 + rand() * 0.52
      water.tri(
        pick([0x84f6ea, 0x7adce2, 0xbcfff1]),
        x,
        -0.58,
        z,
        x + s,
        -0.58,
        z + 0.03,
        x - s * 0.4,
        -0.58,
        z + 0.054,
      )
      if (i % 6 === 0) {
        water.drum(7, b.leaf, x, -0.55, z, 0.19, 0.02)
        water.put('gem', 0xffafcc, x, -0.45, z, 0.1, 0.13, 0.1)
      }
    }
  }
  // Inlaid flagstones along each bend.
  for (const [a, d] of paths) {
    for (let l = 0.8 + rand(); l < d - 1; l += 0.84 + rand() * 0.38) {
      for (const s of [-1, 1]) {
        if (rand() < 0.32) continue
        const t = s * (0.25 + rand() * 0.29),
          x = cos(a) * l - sin(a) * t,
          z = sin(a) * l + cos(a) * t
        const c = mix(b.stone, 0xffe6bc, 0.48 + 0.4 * rand()),
          w = 0.26 + rand() * 0.32
        floor.put('d6', shade(c, 0.74), x, 0.017, z, w, 0.071, w * 0.82, 0, -a)
        floor.put('d6', c, x, 0.056, z, w * 0.98, 0.032, w * 0.8, 0, -a, 0, 0.08)
      }
    }
  }
  for (let i = 0; i < 2100; i++) {
    const a = rand() * TAU,
      d = Math.sqrt(rand()) * (R - 0.15),
      x = cos(a) * d,
      z = sin(a) * d
    const { trail, blend, other } = sample(x, z)
    const bio = rand() < blend ? other : b
    if (trail < 1.53 + rand() * 0.42) {
      if (rand() < 0.39) {
        const s = 0.024 + rand() * 0.095
        floor.put(
          'd5',
          pick([0xffe8ae, 0xcfac80, bio.flower, 0xffe3ce]),
          x,
          0.031,
          z,
          s,
          0.018,
          s * 0.61,
          0,
          a,
        )
      }
      continue
    }
    const edge = clamp(d / R),
      n = sin(x * 2 + z) + sin(z * 1.33 - x)
    if (i < 105 && d > R * 0.64 && trail > 2.65) {
      const s = 0.3 + rand() * 0.53
      const c = rand() < 0.71 ? shade(bio.leaf, 0.71 + rand() * 0.65) : bio.stone
      base.rock(c, x, 0.1, z, s, s * (0.42 + 0.52 * rand()), s * 0.94)
      if (rand() < 0.5)
        base.rock(mix(c, bio.grass, 0.55), x + 0.32, 0.1, z - 0.15, s * 0.73, s * 0.72, s * 0.66)
    } else if (i < 390 && n > -0.6) {
      const petals = pick([0xfff8d5, bio.flower, 0xffc662, 0xfffbe4, 0xc0a1ff])
      for (let j = 0; j < 3; j++) {
        const X = x + rand() * 0.52,
          Z = z + rand() * 0.53,
          h = 0.13 + rand() * 0.37
        plants.tri(bio.leaf, X - 0.035, 0, Z, X + 0.034, 0, Z, X + 0.045, h, Z)
        if (j === 0 && i % 3 === 0) {
          for (let k = 0; k < 3; k++)
            plants.put(
              'gem',
              mix(petals, 0xffffff, k * 0.18),
              X + 0.04,
              h + 0.105 * k,
              Z,
              0.127 - k * 0.019,
              0.14,
              0.115 - k * 0.015,
            )
        } else {
          plants.put('i0', petals, X + 0.04, h, Z, 0.113, 0.067, 0.111, 0, rand() * 6, 0.33)
          plants.put('gem', 0xffbf42, X + 0.046, h + 0.043, Z + 0.012, 0.05, 0.05, 0.05)
        }
      }
    } else {
      const c = mix(bio.leaf, bio.grass, 0.27 + rand() * 0.7),
        t = (0.07 + rand() * 0.23) * (0.5 + edge * 0.51 + n * 0.14)
      for (let j = -1; j < 2; j++) {
        const X = x + j * 0.06
        plants.tri(
          shade(c, 0.8 + rand() * 0.72),
          X - 0.052,
          0,
          z,
          X + 0.062,
          0,
          z,
          X + j * t * 0.59 + 0.04,
          t * (j ? 0.83 : 1.13),
          z - 0.04,
        )
      }
    }
  }
  base.mesh(area)
  floor.mesh(area, matte, false)
  plants.mesh(area, matte, false)
  water.mesh(area, unlit, false)
}

function tree(o, b, kind, rand) {
  const m = new Batch(rand),
    cherry = kind === 'cherry'
  const bark = cherry ? 0x845455 : 0x684858
  for (let i = 0; i < 6; i++) m.rod(bark, 0, 0.68, 0, cos(i) * 1.21, 0.01, sin(i) * 1.2, 0.35, 5, true)
  m.rod(bark, 0, 0, 0, 0.14, 2.1, 0, 0.42, 7)
  if (cherry) {
    m.rod(bark, 0.14, 1.7, 0, -0.35, 3.8, 0.15, 0.32)
    for (let i = 0; i < 7; i++) {
      const a = i * 2.39 + 0.32,
        d = i ? 1.26 + rand() * 0.73 : 0,
        x = cos(a) * d,
        z = sin(a) * d,
        y = i ? 3 + rand() * 1.23 : 4.7
      m.rod(bark, 0.09, 1.34 + 0.16 * i, 0, x * 0.77, y - 0.86, z * 0.7, 0.18)
      m.rod(bark, x * 0.77, y - 0.86, z * 0.7, x, y + 0.55, z, 0.19, 6, true)
      const c = mix(b.tree, 0xfff4cd, 0.02 + rand() * 0.36)
      m.rock(shade(b.tree, 0.68), x, y - 0.35, z, 1.37, 0.91, 1.29, 1, 0.41)
      m.rock(c, x - 0.16, y + 0.23, z, 1.6, 1.21, 1.47, 1, 0.32)
      for (let j = 0; j < 6; j++) {
        const t = rand() * TAU
        m.rock(
          rand() < 0.23 ? mix(b.tree, 0xfff6df, 0.56) : c,
          x + cos(t) * 1.23,
          y + rand() * 0.97 - 0.33,
          z + sin(t) * 1.25,
          0.62,
          0.56,
          0.63,
        )
        if (j === 0 && i % 2) {
          const X = x + cos(t) * 1.04,
            Z = z + sin(t) * 1.06
          m.rod(b.leaf, X, y, Z, X, y - 1.54, Z, 0.029, 4)
          for (let k = 0; k < 6; k++)
            m.put(
              'gem',
              mix(b.tree, 0xffdbdb, 0.34),
              X + ((k % 2) - 0.5) * 0.11,
              y - 0.6 - 0.16 * k,
              Z,
              0.13,
              0.2,
              0.1,
            )
        }
      }
    }
  } else {
    for (let j = 0; j < 5; j++) {
      const w = 1.68 - j * 0.25,
        h = 1.25 + j * 0.89
      const c = mix(b.pine, b.grass, 0.14 * j)
      m.put('c9', c, 0, h + 1, 0, w, 2.47 - j * 0.16, w, 0, rand(), 0, 0.38)
      for (let i = 0; i < 7; i++) {
        const a = (i * TAU) / 7 + j
        m.rod(
          shade(c, 0.8 + rand() * 0.4),
          cos(a) * w * 0.8,
          h + 0.08,
          sin(a) * w * 0.8,
          cos(a) * w * 0.29,
          h + 1.23,
          sin(a) * w * 0.29,
          w * 0.38,
          5,
          true,
        )
      }
    }
  }
  m.mesh(o)
}
function pillar(m, b, x, z, h) {
  const c = b.stone
  m.box(stoneDark, x, 0.17, z, 1.34, 0.34, 1.3)
  m.box(c, x, 0.41, z, 1.14, 0.18, 1.13)
  m.box(shade(c, 0.85), x, h / 2 + 0.24, z, 0.79, h - 0.38, 0.79)
  m.box(c, x, h - 0.14, z, 0.99, 0.25, 1)
  m.box(lightStone, x, h + 0.08, z, 1.1, 0.19, 1.14)
  m.box(brass, x, h - 0.42, z, 0.83, 0.09, 0.84)
  m.put('gem', 0x5e746e, x, h * 0.55, z + 0.416, 0.18, 0.36, 0.065)
  m.put('gem', 0x8fffd9, x, h * 0.55, z + 0.456, 0.111, 0.24, 0.05)
  for (let i = 0; i < 8; i++) {
    m.rock(b.leaf, x + m.rand() - 0.5, h + 0.2, z + m.rand() - 0.5, 0.37, 0.22, 0.33)
    m.put('gem', b.leaf, x - 0.44 + sin(i) * 0.07, h - 0.12 * i, z + 0.5, 0.12, 0.19, 0.12)
  }
}
function arch(o, b, rand, exit) {
  const m = new Batch(rand),
    shine = new Batch(rand)
  for (const s of [-1, 1]) {
    pillar(m, b, s * 1.86, 0, 2.46)
    m.box(stoneDark, s * 1.86, 2.83, 0, 0.69, 0.66, 0.76)
    m.box(brass, s * 1.86, 3.14, 0, 0.84, 0.13, 0.85)
    if (!exit) {
      m.rod(brass, s * 1.44, 3.46, 0.21, s * 1.44, 2.08, 0.21, 0.023, 4)
      shine.put('gem', 0xfff99f, s * 1.44, 1.95, 0.21, 0.141, 0.32, 0.14)
      glow(o, s * 1.44, 1.95, 0.31, 1.6)
    }
  }
  for (let i = 0; i < 11; i++) {
    const a = ((i + 0.5) * Math.PI) / 11,
      x = 1.86 * cos(a),
      y = 3.14 + sin(a) * 1.67
    m.box(
      i === 5 ? lightStone : shade(b.stone, 0.86 + 0.22 * rand()),
      x,
      y,
      0,
      i === 5 ? 1.23 : 0.82,
      0.488,
      0.87,
      0,
      0,
      a,
    )
    m.box(0x69848a, x, y, 0.441, 0.16, 0.51, 0.04, 0, 0, a)
    if (i % 3 === 1) shine.box(0x94fff4, x, y, 0.468, 0.067, 0.48, 0.034, 0, 0, a)
    if (i > 6 || i < 3) {
      m.rock(b.leaf, x * 1.11, y + 0.42, 0.056, 0.55, 0.37, 0.63)
      for (let k = 0; k < 7; k++)
        m.put(
          'gem',
          k % 3 ? b.leaf : b.flower,
          x + sin(k) * 0.088,
          y + 0.4 - 0.15 * k,
          0.53,
          0.15,
          0.25,
          0.12,
        )
    }
  }
  m.put('gem', brass, 0, 4.76, 0.52, 0.46, 0.74, 0.19)
  shine.put('gem', 0x91fff9, 0, 4.76, 0.66, 0.31, 0.52, 0.12)
  glow(o, 0, 4.76, 0.9, 2, 0x53fff7)
  m.mesh(o)
  shine.mesh(o, unlit, false)
}
function decorate(area, r, fade) {
  const rand = random(r.seed + 437),
    b = biomes[r.bio]
  for (const p of r.props) {
    const o = group(area, p.x - r.x, 0, p.z - r.z),
      s = p.size * (r.id && ['pine', 'cherry'].includes(p.kind) ? 0.82 : 1)
    o.scale.setScalar(s)
    const m = new Batch(rand),
      light = new Batch(rand)
    switch (p.kind) {
      case 'cherry':
      case 'pine':
        // A crown on a seasonal seam carries the neighbouring grove's colours.
        const neighbour = nearest(p, r.edges)
        const weight = clamp((18.4 - dist(p, neighbour)) * 0.16, 0, 0.68)
        const next = biomes[neighbour.bio]
        tree(
          o,
          { ...b, pine: mix(b.pine, next.pine, weight), tree: mix(b.tree, next.tree, weight) },
          p.kind,
          rand,
        )
        shadow(o, 0, 0, 5)
        fade.push({ o, p, size: s * (p.kind === 'pine' ? 1.48 : 3.1), height: s * 5.7 })
        break
      case 'pillar':
        o.rotation.y = rand() - 0.5
        pillar(m, b, 0, 0, 2.92)
        shadow(o, 0, 0, 2.2)
        fade.push({ o, p, size: 0.84 * s, height: 3.3 * s })
        break
      case 'lamp':
        m.drum(6, stoneDark, 0, 0.15, 0, 0.48, 0.3)
        m.drum(6, b.stone, 0, 0.61, 0, 0.26, 0.78)
        m.drum(6, stoneDark, 0, 1.03, 0, 0.47, 0.16)
        light.drum(6, 0xffefa0, 0, 1.32, 0, 0.29, 0.45)
        for (let i = 0; i < 4; i++)
          m.box(wood, 0.23 * cos(i * 1.57), 1.31, 0.23 * sin(i * 1.57), 0.048, 0.48, 0.048)
        m.put('c6', 0x486878, 0, 1.74, 0, 0.57, 0.45, 0.57)
        m.put('gem', brass, 0, 2, 0, 0.114, 0.24, 0.114)
        glow(o, 0, 1.34, 0.32, 2.78, 0xffb533, 0.72)
        break
      case 'crystal':
        for (let i = -1; i <= 1; i++) {
          m.rock(b.stone, i * 0.34, 0.13, 0, 0.51, 0.44, 0.55)
          m.put(
            'gem',
            i ? 0x64dedb : 0x47c5ce,
            i * 0.39,
            0.82,
            -0.1,
            0.33,
            i ? 0.74 : 1.19,
            0.33,
            0.13,
            i * 0.5,
            -i * 0.38,
            0.44,
          )
          light.put('gem', 0xcaffff, i * 0.41, 0.89, 0.16, 0.078, i ? 0.29 : 0.46, 0.056, 0, 0, -i * 0.4)
        }
        glow(o, 0, 1.28, 0.25, 2.42, 0x61ffff, 0.69)
        break
      case 'arch':
        o.rotation.y = -r.dir - Math.PI / 2
        arch(o, b, rand, false)
        fade.push({ o, p, size: 2.31, height: 5.22 })
    }
    m.mesh(o)
    light.mesh(o, unlit, false)
  }
}
function bridge(parent, { a, b }) {
  const length = dist(a, b) - a.radius - b.radius + 2.6
  const p = offset(a, angle(a, b), a.radius - 1.3 + length / 2),
    o = group(parent, p.x, 0, p.z)
  o.rotation.y = -angle(a, b)
  const rand = random(a.seed + b.seed),
    m = new Batch(rand)
  for (const s of [-1, 1]) {
    m.box(wood, 0, -0.18, s * 1.21, length, 0.38, 0.27)
    for (let k = 0; k <= 4; k++) {
      const x = length * (k / 4 - 0.5)
      m.drum(7, wood, x, 0.13, s * 1.69, 0.16, 1.74)
      m.drum(7, 0xd29964, x, 1, s * 1.69, 0.159, 0.05)
      m.drum(7, 0xfada99, x, 0.76, s * 1.69, 0.18, 0.15)
      if (k < 4)
        for (let l = 0; l < 2; l++)
          m.rod(
            0xe4c089,
            x + (l * length) / 8,
            l ? 0.57 : 0.8,
            s * 1.69,
            x + ((l + 1) * length) / 8,
            l ? 0.8 : 0.57,
            s * 1.69,
            0.048,
          )
    }
  }
  const count = Math.ceil(length / 0.54)
  for (let k = 0; k < count; k++) {
    m.box(
      mix(0xb77451, 0xf3c180, rand() * 0.88),
      length * ((k + 0.5) / count - 0.5),
      -0.048,
      0,
      length / count - 0.034,
      0.208,
      3.64 + rand() * 0.22,
      0,
      (rand() - 0.5) * 0.023,
    )
  }
  m.mesh(o)
  return o
}
