'use strict'

// Travel gear, in equipment order. Raised trim and folded surfaces catch the
// portrait light, with small unlit facets for polished edges and reflections.
function gearModel(o, key) {
  const root = group(o)
  root.rotation.set(-0.2, -0.095, 0)
  const m = new Batch(),
    gleam = new Batch()
  const gold = 0xffb534,
    sun = 0xffdf70,
    darkGold = 0xb05620,
    ivory = 0xfff2d8
  const sides = [-1, 1]
  function jewel(x, y, z, size, color) {
    m.put('gem', gold, x, y, z, size, size * 1.15, size * 0.62)
    m.put('gem', color, x, y, z + size * 0.39, size * 0.69, size * 0.82, size * 0.58)
    gleam.put(
      'gem',
      ivory,
      x - size * 0.2,
      y + size * 0.29,
      z + size * 0.78,
      size * 0.135,
      size * 0.21,
      size * 0.122,
    )
  }
  function strip(a, b, c, d, color) {
    m.tri(color, ...a, ...b, ...c)
    m.tri(color, ...a, ...c, ...d)
  }

  if (key === 0) {
    // Three flight feathers on each side of a folded, gold-veined leaf.
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const x = s * (0.881 - 0.066 * i),
          y = 0.531 - i * 0.282
        const base = [s * 0.09, -0.11 - i * 0.096, -0.082]
        const tip = [x, y, -0.14],
          ridge = [x * 0.75, y - 0.155, 0.064]
        m.tri(0xe2fff8, ...base, ...tip, ...ridge)
        m.tri(0x75d4dc, ...base, ...ridge, x * 0.796, y - 0.291, -0.106)
        m.tri(0x329dbe, ...ridge, ...tip, x * 0.796, y - 0.291, -0.106)
      }
      const tip = [0.09, 0.803, 0],
        middle = [0, 0.027, 0.293],
        base = [0, -0.446, 0.118]
      const shoulder = [s * 0.293, 0.326, 0.097],
        hip = [s * 0.371, -0.082, 0.136]
      m.tri(s < 0 ? 0xb6ed48 : 0x7dcd43, ...tip, ...middle, ...shoulder)
      m.tri(s < 0 ? 0x73d735 : 0x36b651, ...shoulder, ...middle, ...hip)
      m.tri(s < 0 ? 0x35b952 : 0x148b56, ...hip, ...middle, ...base)
      m.rod(sun, ...shoulder, ...middle, 0.024, 5)
      m.rod(gold, ...hip, 0, -0.214, 0.241, 0.025, 5)
      m.rod(gold, ...base, ...hip, 0.038, 6)
    }
    m.rod(gold, -0.175, -0.734, 0.205, 0, 0.053, 0.31, 0.055, 7)
    m.rod(sun, 0, 0.019, 0.306, 0.09, 0.803, 0, 0.041, 6, true)
    jewel(-0.064, -0.309, 0.325, 0.191, 0x09d9d2)
  }

  if (key === 1) {
    root.rotation.x = -0.044
    root.scale.setScalar(0.9)
    for (const s of [1, -1]) {
      const shoe = group(root, s * 0.345 - 0.094, 0.132 * s, -s * 0.205 - 0.097)
      shoe.rotation.y = 0.536 + s * 0.074
      const b = new Batch()
      b.box(0x292635, 0, -0.467, 0.167, 0.613, 0.139, 0.96)
      b.box(0x7f4434, 0, -0.376, 0.167, 0.624, 0.097, 0.971)
      b.put('i1', 0x99492c, 0, -0.271, 0.234, 0.329, 0.242, 0.373)
      b.put('i1', 0x687d97, 0, -0.291, 0.531, 0.334, 0.207, 0.247)
      b.put('d9', 0xb76136, 0, 0.036, 0, 0.303, 0.822, 0.314)
      b.box(0x70322a, 0, 0.042, 0.285, 0.278, 0.553, 0.078)
      for (const z of [-0.217, 0.093, 0.447]) b.box(0x344351, 0, -0.554, z, 0.619, 0.089, 0.124)
      for (const sign of sides) {
        b.rod(0xffda83, sign * 0.132, 0.286, 0.327, -sign * 0.136, 0.143, 0.336, 0.034)
        b.rod(0xffda83, sign * 0.132, 0.145, 0.327, -sign * 0.136, -0.011, 0.336, 0.034)
      }
      b.put('d10', 0x60302b, 0, -0.104, 0.026, 0.335, 0.151, 0.336)
      b.box(gold, -0.331, -0.096, 0, 0.064, 0.209, 0.234)
      b.box(0x753827, -0.371, -0.096, 0, 0.029, 0.104, 0.13)
      b.drum(10, gold, 0, 0.346, 0, 0.348, 0.073)
      b.drum(10, ivory, 0, 0.472, 0, 0.369, 0.188)
      b.drum(10, 0x442732, 0, 0.571, 0, 0.238, 0.014)
      for (let i = 0; i < 10; i++) {
        const angle = (i * TAU) / 10
        b.put('i0', ivory, 0.326 * sin(angle), 0.46, 0.326 * cos(angle), 0.104, 0.133, 0.104)
      }
      b.mesh(shoe)
    }
  }

  if (key === 2) {
    // Pleated cape. A bright lining around the deep hood catches the light.
    const folds = [0x156255, 0x33a75c, 0x81d647, 0x329550, 0x267857, 0x115e53]
    for (const s of sides) {
      let prev, prevHem
      for (let i = 0; i <= folds.length; i++) {
        const t = i / folds.length
        const p = [
          s * (0.103 + 0.643 * t),
          -0.737 + t * 0.23 + 0.068 * sin(i * 2.45),
          (i % 2 ? 0.099 : 0.326) - 0.453 * t * t,
        ]
        const hem = [p[0], p[1] + 0.07, p[2] + 0.007]
        if (i) {
          m.tri(folds[i - 1], s * 0.116, 0.269, 0.066, ...p, ...prev)
          strip(prev, p, hem, prevHem, i % 2 ? sun : gold)
        }
        prev = p
        prevHem = hem
      }
      m.rod(gold, s * 0.103, -0.737, 0.326, 0, 0.136, 0.362, 0.027, 6)
      m.put('i1', 0x57c552, s * 0.258, 0.017, 0.186, 0.369, 0.167, 0.257, 0, 0, -s * 0.535)
    }
    m.put('i1', 0x247749, 0, -0.248, -0.061, 0.469, 0.535, 0.202)
    m.put('i1', 0x3eac4d, 0, 0.399, -0.023, 0.472, 0.442, 0.458)
    m.put('i1', 0xa3d749, 0, 0.389, 0.216, 0.425, 0.345, 0.28)
    m.put('i2', 0x132937, 0, 0.382, 0.423, 0.346, 0.264, 0.147)
    jewel(0, 0.059, 0.548, 0.202, 0x33e8ec)
  }

  if (key === 3) {
    // Scallop valves fan away from the hinge. Each rib has a contrasting lip.
    root.scale.setScalar(0.884)
    root.position.y = -0.03
    for (const top of [true, false]) {
      for (let i = -4; i <= 4; i++) {
        const a = i * 0.268,
          r = 0.995 - 0.041 * Math.abs(i)
        const x = sin(a) * r,
          y = -0.218 + cos(a) * r * (top ? 1 : -0.43)
        const z = top ? -0.382 : -0.349 + cos(a) * r * 0.927
        const c = top ? (i % 2 ? 0xf19ee8 : 0xb674d2) : i % 2 ? 0xfc8ea8 : 0xe76f9e
        m.rod(c, x * 0.89, y, z, 0, -0.263, -0.396, 0.179, 7, true)
        m.put('i1', c, x * 0.89, y, z, 0.175, 0.145, 0.135)
        m.put('i1', top ? 0xffd5ec : 0xffc7ba, x * 0.89, y + 0.023, z + 0.066, 0.155, 0.106, 0.113)
      }
    }
    const pearl = m.pos.length
    m.put('i2', 0xffffff, 0, 0.088, 0.132, 0.487, 0.487, 0.487)
    for (let i = pearl; i < m.pos.length; i += 3) {
      const t = 0.43 + m.pos[i + 1] - m.pos[i] * 0.48
      mix(0x2353d9, 0x66edff, t).toArray(m.col, i)
    }
    gleam.put('i1', 0xf1ffff, -0.249, 0.362, 0.458, 0.113, 0.111, 0.087)
    gleam.put('i0', 0xeaffff, -0.331, 0.184, 0.503, 0.043, 0.047, 0.041)
  }

  if (key === 4) {
    root.rotation.z = -0.328
    // Turn the bell profile one facet at a time for a wide, flared rim.
    const rings = [
      [0.106, 0.467, sun],
      [0.323, 0.389, gold],
      [0.43, 0.19, gold],
      [0.467, -0.118, gold],
      [0.56, -0.251, darkGold],
      [0.596, -0.301, sun],
      [0.674, -0.382, gold],
      [0.674, -0.479, darkGold],
    ]
    for (let i = 0; i < 16; i++) {
      const at = (j, ring) => [ring[0] * sin((j * TAU) / 16), ring[1], ring[0] * cos((j * TAU) / 16)]
      for (let j = 1; j < rings.length; j++) {
        const a = rings[j - 1],
          b = rings[j]
        strip(at(i, a), at(i + 1, a), at(i + 1, b), at(i, b), a[2])
      }
    }
    m.drum(16, 0x85341d, 0, -0.484, 0, 0.62, 0.014)
    m.put('i1', gold, 0, -0.572, 0, 0.199, 0.204, 0.199)
    for (let i = 0; i < 12; i++) {
      const a = (TAU * i) / 12,
        b = a + TAU / 12
      m.rod(gold, 0.17 * sin(a), 0.623 + 0.17 * cos(a), 0, 0.17 * sin(b), 0.623 + 0.17 * cos(b), 0, 0.055)
    }
    for (const s of sides) {
      m.put('i1', 0xe53443, s * 0.196, 0.47, 0.239, 0.228, 0.146, 0.152, 0, 0, s * 0.38)
      m.put('gem', 0xb21739, s * 0.185, 0.308, 0.364, 0.14, 0.226, 0.093, 0, 0, s * 0.896)
      m.put('gem', 0xc36625, s * 0.188, 0.009, 0.418, 0.061, 0.098, 0.031, 0, s * 0.39)
    }
    jewel(0, 0.464, 0.389, 0.136, 0x18ddd7)
    gleam.put('gem', 0xffffb0, -0.241, -0.051, 0.405, 0.049, 0.161, 0.033, 0, -0.56)
  }

  if (key === 5) {
    // Swept vanes follow a curved shaft from a scarlet base to a sunlit tip.
    root.rotation.z = -0.719
    const vane = [0xc42348, 0xf03c39, 0xff622a, 0xff952c, 0xffbb27, 0xffdf4a, 0xffed80]
    const shaft = (t) => [-0.17 + 0.42 * t * t, -0.689 + 1.653 * t, 0.093 + t * 0.052]
    for (let i = 0; i < vane.length; i++) {
      const t = i * 0.117,
        p = shaft(t),
        q = shaft(t + 0.165)
      const w = 0.182 + 0.241 * sin(Math.PI * (t + 0.206))
      for (const s of sides) {
        const outer = [p[0] + w * s + 0.054, p[1] + (s > 0 ? 0.235 : 0.353), -0.035]
        const tip = i === 6 ? shaft(1) : [outer[0] + 0.073 + 0.096 * s, outer[1] + 0.172, -0.073]
        m.tri(s > 0 ? shade(vane[i], 0.668) : vane[i], ...p, ...q, ...outer)
        m.tri(vane[i], ...outer, ...q, ...tip)
      }
      m.rod(sun, ...p, ...q, 0.048 - 0.023 * t, 6)
    }
    m.rod(ivory, ...shaft(0.81), ...shaft(1), 0.037, 6, true)
    m.rod(gold, ...shaft(-0.218), ...shaft(0.06), 0.043, 7)
    jewel(-0.17, -0.638, 0.147, 0.154, 0xed3a3b)
  }
  m.mesh(root)
  gleam.mesh(root, unlit, false)
}
