'use strict'

// Each grove uses the same facet colours and shared materials as the island.
function groveModel(o, b, kind, rand) {
  const m = new Batch(rand),
    light = new Batch(rand),
    turn = TAU * rand()

  function flower(x, y, z, s, color) {
    for (let k = 0; k < 5; k++) {
      const a = turn + (k * TAU) / 5
      m.put('gem', color, x + s * sin(a), y + s * 0.3, z + s * cos(a), s * 0.85, s * 0.56, s * 1.18, -0.5, a)
    }
    m.rock(0xffdb65, x, y + s * 0.85, z, s * 0.72, s, s * 0.72)
  }

  if (kind === 'palm') {
    const lean = 0.42 + rand() * 0.4,
      x = cos(turn) * lean,
      z = sin(turn) * lean
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) ** 2,
        c = ((i + 1) / 9) ** 2,
        y = 0.5 * i,
        r = 0.36 - i * 0.018
      m.rod(i % 2 ? 0xb07751 : 0xc98e59, x * a, y - 0.16, z * a, x * c, y + 0.47, z * c, r, 7)
      m.drum(7, 0x976048, x * a, y, z * a, r + 0.04, 0.107)
    }
    // Notched paired leaflets fold downward from each arching midrib.
    for (let i = 0; i < 12; i++) {
      const a = turn + i * 2.4,
        len = (i < 7 ? 2.56 : 1.71) + rand() * 0.34,
        fall = i < 7 ? 1.08 + rand() * 0.62 : -0.44 + rand() * 0.5,
        c = mix(0x108367, 0xa2d441, i / 13 + rand() * 0.16)
      const rib = (t, w = 0) => [
        x + t * len * cos(a) - w * sin(a),
        4.43 + t * (2.47 - (2.47 + fall) * t) - Math.abs(w) * 0.54,
        z + t * len * sin(a) + w * cos(a),
      ]
      for (let j = 0; j < 5; j++) {
        const t = j / 5,
          width = sin((t + 0.1) * Math.PI) * 0.41 + 0.11
        for (const sign of [-1, 1]) {
          const end = rib(t + 0.24, sign * width),
            edge = rib(t + 0.047, sign * width * 0.69)
          m.tri(c, ...rib(t), ...edge, ...end)
          m.tri(shade(c, 0.83), ...rib(t), ...end, ...rib(t + 0.2))
          if (j) m.tri(c, ...rib(t - 0.2), ...rib(t), ...edge)
        }
      }
    }
    for (let i = 0; i < 5; i++) {
      const a = turn + i * 1.26
      m.rock(
        i % 2 ? 0xd07939 : 0xffae3e,
        x + cos(a) * 0.35,
        3.97 + rand() * 0.27,
        z + sin(a) * 0.35,
        0.25,
        0.34,
        0.25,
      )
    }
    flower(0.35, 0.12, 0.28, 0.21, b.flower)
    flower(-0.19, 0.11, 0.46, 0.15, 0xffc694)
  }

  if (kind === 'icepine') {
    m.drum(7, 0x684858, 0, 0.91, 0, 0.42, 2.53)
    for (let j = 0; j < 5; j++) {
      const r = 1.69 - j * 0.25,
        y = 1.07 + j * 0.76,
        c = mix(b.pine, 0x256272, 0.54 - j * 0.1)
      m.put('c9', c, 0, y + 0.98, 0, r, 2.21, r, 0, turn, 0, 0.33)
      m.put('c9', 0xe9f9ff, 0, y + 1.19, 0, r * 0.97, 1.9, r * 0.97, 0, turn, 0, 0.17)
      for (let k = 0; k < 7; k++) {
        const a = (k * TAU) / 7 + j,
          x = cos(a) * r,
          z = sin(a) * r,
          h = y + rand() * 0.19
        m.rod(c, x * 0.84, h, z * 0.84, x * 0.27, h + 1.08, z * 0.27, r * 0.32, 5, true)
        m.rock(0xe4f6ff, x * 0.75, h + 0.27, z * 0.75, r * 0.34, 0.25, r * 0.36)
        if (k % 3 === 0) m.rod(0x9fe5ff, x, h + 0.2, z, x, h - rand() * 0.39, z, 0.09, 5, true)
      }
    }
  }

  if (kind === 'willow' || kind === 'liana') {
    const swamp = kind === 'willow',
      bark = swamp ? 0x654453 : 0x784443
    m.drum(8, bark, 0, 1.85, 0, 0.48, 4.08, turn)
    m.rock(b.tree, 0, 4.93, 0, 1.63, 1.1, 1.53, 1, 0.37)
    for (let i = 0; i < 7; i++) {
      const a = turn + (TAU * i) / 7,
        x = cos(a),
        z = sin(a),
        y = 3.62 + rand() * 0.94,
        c = mix(b.tree, swamp ? 0xc4e888 : 0x92e34b, rand() * 0.48 + 0.09)
      // Arched stilt roots in the marsh, deep buttresses under the canopy.
      m.rod(bark, 0, 1.44, 0, x * 0.93, 0.79, z * 0.93, 0.22, 5)
      m.rod(bark, x * 0.87, 0.88, z * 0.87, x * 1.25, -0.37, z * 1.25, 0.26, 5, true)
      if (!swamp) m.tri(bark, 0, 2.15, 0, x * 1.26, -0.18, z * 1.26, 0, -0.18, 0)
      m.rod(bark, 0, 2.47, 0, x * 1.71, y, z * 1.71, 0.24)
      m.rock(shade(c, 0.61), x * 1.38, y - 0.26, z * 1.38, 1.27, 0.71, 1.26, 0, 0.41)
      m.rock(c, x * 1.5, y + 0.13, z * 1.5, 1.33, 0.87, 1.22, 1, 0.42)
      if (swamp) {
        for (let k = -2; k <= 2; k++) {
          const X = x * 2.23 - z * 0.28 * k,
            Z = z * 2.23 + x * 0.28 * k,
            drop = 1.11 + rand() * 1.74
          m.rod(c, X, y + 0.28, Z, X, y - drop, Z, 0.14, 4, true)
          for (let j = 0; j < 4; j++)
            m.put(
              'gem',
              mix(c, 0xcde96a, j * 0.12),
              X + 0.08 * sin(j * 3),
              y - (j * drop) / 4,
              Z,
              0.19,
              0.49,
              0.15,
              0,
              0,
              0.19,
            )
          if (k === 0) m.put('gem', 0xfcf9af, X, y - drop, Z, 0.1, 0.21, 0.1)
        }
      } else {
        const next = a + TAU / 7,
          low = 1.42 + rand() * 1.12,
          X = cos(next) * 2.26,
          Z = sin(next) * 2.26
        m.rod(b.leaf, x * 2.19, y, z * 2.19, X, low, Z, 0.083)
        m.rod(b.leaf, X, low, Z, X, 4.17, Z, 0.074)
        for (let j = 0; j < 5; j++)
          m.put('gem', c, X + x * 0.12, low + j * 0.23, Z, 0.19, 0.35, 0.1, -0.45, a, 0.68)
        if (i % 2) flower(X, low + 0.14, Z + 0.1, 0.17, b.flower)
        else {
          for (let j = -1; j <= 1; j++)
            m.put(
              'gem',
              0x2cab63,
              x * 2.03,
              y + 0.74,
              z * 2.03,
              0.34,
              0.16,
              0.83,
              -0.55,
              Math.PI / 2 - a + j,
              0,
            )
          flower(x * 2.02, y + 1.01, z * 2.02, 0.24, b.flower)
        }
        // Interlocked workers brace the base of each major branch.
        for (let j = 0; j < 6; j++) {
          const r = 0.51 + j * 0.126
          m.put(
            'gem',
            j % 2 ? 0xea8b32 : 0x492c43,
            x * r,
            2.22 + ((y - 2.47) * r) / 1.71,
            z * r,
            0.096,
            0.113,
            0.096,
          )
        }
      }
    }
    if (!swamp) {
      // Repeat a short section of the moving colony up the trunk in a single draw.
      const ants = new Batch(rand)
      for (let j = 0; j < 19; j++) {
        const a = turn + j * 0.39
        ants.put('gem', 0xfaae42, 0.49 * cos(a), j * 0.164, 0.49 * sin(a), 0.11, 0.1, 0.11)
        ants.put(
          'gem',
          0x39263c,
          0.51 * cos(a + 0.18),
          j * 0.164 + 0.08,
          0.51 * sin(a + 0.18),
          0.08,
          0.088,
          0.08,
        )
      }
      const column = ants.mesh(o, matte, false)
      o.userData.animate = (t) => {
        const step = (t * 3.4 + turn) % 1
        column.rotation.y = -0.39 * step
        column.position.y = 0.164 * step
      }
    }
  }

  if (kind === 'spire') {
    // A fractured snow line follows the ridges of the rock.
    for (let i = 0; i < 4; i++) {
      const a = turn + i * 2.09,
        x = i ? cos(a) * 0.77 : 0,
        z = i ? sin(a) * 0.77 : 0,
        h = i ? 1.34 + rand() * 1.17 : 3.48 + rand() * 0.46,
        r = i ? 0.57 : 1.02,
        tip = [x + 0.18, h, z - 0.07],
        base = [],
        edge = []
      for (let j = 0; j < 7; j++) {
        const t = turn + (TAU * j) / 7,
          k = 0.49 + rand() * 0.29
        base.push([x + r * cos(t), -0.52, z + r * sin(t)])
        edge.push([x + 0.14 + r * (1.14 - k) * cos(t), h * k, z + r * (1.14 - k) * sin(t)])
      }
      for (let j = 0; j < 7; j++) {
        const k = (j + 1) % 7,
          c = shade(b.stone, 0.58 + rand() * 0.38)
        m.tri(c, ...base[j], ...edge[j], ...edge[k])
        m.tri(shade(c, 0.82), ...base[j], ...edge[k], ...base[k])
        m.tri(mix(0xb6daf2, 0xfaffff, rand()), ...edge[j], ...tip, ...edge[k])
      }
    }
  }

  if (kind === 'fungus') {
    for (let i = 0; i < 4; i++) {
      const a = turn + i * 2.09,
        x = i ? cos(a) * 0.8 : 0,
        z = i ? sin(a) * 0.8 : 0,
        s = i ? 0.31 + rand() * 0.32 : 1,
        y = s * 1.68,
        c = mix(0x854cca, 0xf667ae, rand())
      m.drum(7, 0xe0b5b9, x, y * 0.39, z, 0.27 * s, y * 1.26)
      m.put('c8', 0xffd7bd, x, y * 0.56, z, s * 0.47, s * 0.53, s * 0.47)
      m.put('i1', c, x, y + s * 0.17, z, 1.15 * s, s * 0.59, 1.15 * s, 0, a, 0, 0.29)
      for (let j = 0; j < 8; j++) {
        const t = j * 0.87 + a,
          r = (0.44 + (j % 2) * 0.38) * s
        light.rock(
          0xa6ffed,
          x + r * cos(t),
          y + (j % 2 ? 0.54 : 0.66) * s,
          z + r * sin(t),
          s * 0.14,
          s * 0.1,
          s * 0.14,
        )
      }
    }
  }

  if (kind === 'nest') {
    // Eggs closer to the slow centre are younger than those at the edge.
    for (let i = 0; i < 4; i++)
      m.drum(16, mix(0x94f8f6, 0x3577bf, i / 3), 0, -0.17 + i * 0.018, 0, 1.43 - i * 0.27, 0.48)
    for (let i = 0; i < 6; i++) {
      const a = turn + i * 2.4,
        x = cos(a) * (0.23 + i * 0.208),
        z = sin(a) * (0.23 + i * 0.208),
        r = 0.14 + i * 0.023
      m.put('i1', mix(0xb0f2ff, 0xffe6a9, i / 5), x, r + 0.09, z, r, r * 1.39, r, 0.14, a, 0.19)
      for (let j = 0; j < 3; j++)
        m.put(
          'gem',
          0x6596b3,
          x + r * 0.84 * sin(j * 2.1),
          r * 1.63 + 0.09,
          z + r * 0.84 * cos(j * 2.1),
          0.057,
          0.09,
          0.054,
        )
    }
    for (let i = 0; i < 19; i++) {
      const a = turn + (TAU * i) / 19,
        r = i % 2 ? 0.88 : 1.38
      light.put('gem', 0xd2fff9, cos(a) * r, 0.19 + rand() ** 2 * 0.67, sin(a) * r, 0.045, 0.106, 0.045)
      light.put('gem', 0xb8ffff, cos(a) * 1.29, 0.084, sin(a) * 1.29, 0.038, 0.016, 0.18, 0, -a)
    }
  }
  m.mesh(o)
  const glints = light.mesh(o, unlit, false)
  if (kind === 'nest')
    o.userData.animate = (t) => {
      glints.rotation.y = t * 0.34
    }
}
