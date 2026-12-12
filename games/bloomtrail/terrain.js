'use strict'
// Use the same facets, cut stones and flower clusters as the island. Each batch
// belongs to one chunk. No surface, plant or random state outlives that chunk.
function renderLand(area, i, j) {
  const rand = random(chunkSeed(i, j))
  const ground = new Batch(rand),
    plants = new Batch(rand),
    water = new Batch(rand)
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const cells = 24,
    step = SIDE / cells
  const flagstones = new Set()

  function vertex(u, v) {
    // Keep the entire perimeter on the lattice so independently streamed
    // neighbours agree down to the last vertex, even west and south of zero.
    const edge = !u || !v || u === cells || v === cells
    const x = i * SIDE + step * (u + (edge ? 0 : (rand() - 0.5) * 0.39))
    const z = j * SIDE + step * (v + (edge ? 0 : (rand() - 0.5) * 0.39))
    const s = sample(x, z)
    const b = biomes[s.bio]
    const wave = (sin(x * 0.63 + z * 0.22) + sin(z * 0.95 - x * 0.32) + sin(x * 1.5 + z * 0.8)) * 0.06
    const turf = mix(b.grass, b.edge, s.patch * (s.bio === 2 ? 0.55 : 0.87) + wave)
    // Ridges expose their stone sides, but once on a plateau snow settles.
    if (s.slope) turf.lerp(rgb(b.stone), 2.92 * s.slope * (1 - s.slope))
    if (s.bio === 3) turf.lerp(rgb(0xffe6a3), clamp(0.58 - s.y * 2.1 + wave))
    if (s.trail < 2.5) turf.lerp(rgb(b.trail), clamp((1.91 - s.trail + wave + rand() * 0.36) * 0.96))
    return { ...s, x, z, turf: turf.multiplyScalar(1 + wave * 0.45) }
  }

  function flower(x, y, z, b, bio) {
    const petals = pick([0xfff8d5, b.flower, b.flower, 0xffc662, bio === 1 ? 0xf46633 : 0xc0a1ff])
    for (let k = -1; k <= 1; k++) {
      const X = x + k * 0.17,
        Z = z + rand() * 0.26 - 0.13,
        h = 0.13 + rand() * 0.37
      plants.tri(b.leaf, X - 0.035, y - 0.085, Z, X + 0.034, y - 0.085, Z, X + 0.045, y + h, Z)
      if (!k && rand() < 0.45) {
        for (let n = 0; n < 3; n++) {
          plants.put(
            'gem',
            mix(petals, 0xffffff, n * 0.18),
            X + 0.04,
            y + h + 0.105 * n,
            Z,
            0.127 - n * 0.019,
            0.14,
            0.115 - n * 0.015,
          )
        }
      } else {
        plants.put('i0', petals, X + 0.04, y + h, Z, 0.113, 0.067, 0.111, 0, rand() * 6, 0.33)
        plants.put('gem', 0xffbf42, X + 0.046, y + h + 0.043, Z + 0.012, 0.05, 0.05, 0.05)
      }
    }
  }

  function reeds(x, y, z, b) {
    for (let k = -2; k <= 2; k++) {
      const X = x + k * 0.09,
        Z = z + rand() * 0.2
      const tip = X + k * 0.083,
        h = y + 0.33 + rand() * 0.47
      plants.tri(shade(b.leaf, 0.68 + rand()), X - 0.06, y - 0.12, Z, X + 0.06, y - 0.12, Z, tip, h, Z)
      if (k === 0 || k === -1) plants.put('gem', k ? 0xb46646 : 0xffc266, tip, h, Z, 0.06, 0.18, 0.06)
    }
  }

  function shore(x, y, z, bio, b, depth) {
    const r = rand()
    if (bio === 2) {
      // Thin white fissures, trapped bubbles and floating pieces of rime ice.
      if (r < 0.026) {
        const a = rand() * TAU
        for (const t of [a, a + 2.45, a + 3.78]) {
          const d = 0.32 + rand() * 0.71
          water.tri(
            0xdcffff,
            x,
            y,
            z,
            x + d * cos(t),
            y,
            z + d * sin(t),
            x - 0.045 * sin(t),
            y,
            z + 0.045 * cos(t),
          )
        }
      } else if (r < 0.077) {
        water.put('d6', 0xc8f4ff, x, y, z, 0.07 + rand() * 0.21, 0.018, 0.13, 0, rand() * 6)
      }
    } else if (bio === 1 && r < 0.106) {
      plants.put('gem', pick([0xff7c39, 0xffcf55, 0xb34536]), x, y, z, 0.076, 0.026, 0.176, 0, rand() * 6)
    } else if ((bio === 5 || bio === 4) && depth < 0.36 && r < 0.21) {
      reeds(x, y, z, b)
    } else if (bio === 3 && depth < 0.26 && r < 0.075) {
      // Starfish on the bright sand beneath the shallows.
      const coral = rand() < 0.5 ? 0xff986a : 0xffce73
      for (let k = 0; k < 5; k++) {
        const a = (k * TAU) / 5
        water.put('gem', coral, x + sin(a) * 0.086, y, z + cos(a) * 0.086, 0.064, 0.039, 0.129, 0, a)
      }
    } else if (bio !== 3 && r < (bio === 5 ? 0.09 + 0.072 * sin(x * 0.78 + z) : 0.035)) {
      const w = 0.12 + rand() * 0.19
      plants.drum(7, mix(b.leaf, 0xc7e36a, rand() * 0.55), x, y, z, w, 0.025)
      if (rand() < 0.33) {
        for (const s of [-1, 0, 1]) {
          plants.put(
            'gem',
            s ? 0xffaff0 : 0xfff5aa,
            x + s * 0.069,
            y + 0.086,
            z,
            0.063,
            0.117,
            0.07,
            0,
            0,
            -s * 0.73,
          )
        }
      }
    }
  }

  function bank(x, y, z, b, bio, steep) {
    const w = 0.19 + rand() * (steep ? 0.58 : 0.37)
    const h = w * (0.32 + rand() * 0.49)
    ground.rock(shade(b.stone, 0.6 + rand() * 0.47), x, y, z, w, h, w * 0.85)
    if (bio === 2 || rand() < 0.55) {
      ground.rock(bio === 2 ? 0xeffbff : b.edge, x, y + 0.6 * h, z, w * 0.82, h * 0.62, w * 0.76)
    }
  }

  function facet(a, b, c) {
    const x = (a.x + b.x + c.x) / 3,
      z = (a.z + b.z + c.z) / 3
    const d2 = x * x + z * z
    const depth = (a.depth + b.depth + c.depth) / 3
    const bio = b.bio === c.bio ? b.bio : a.bio,
      palette = biomes[bio]
    // Scatter directly on the rendered triangle, even on a steep hillside.
    const u = rand() * 0.5,
      v = rand() * 0.5,
      w = 1 - u - v
    const X = u * a.x + v * b.x + w * c.x,
      Y = u * a.y + v * b.y + w * c.y,
      Z = u * a.z + v * b.z + w * c.z
    const wet = Number(a.depth > 0) + Number(b.depth > 0) + Number(c.depth > 0)
    if (d2 < 256 || wet >= 2) {
      const sea = d2 < 256
      const color = sea
        ? 0x50cbd7
        : shade(
            mix(palette.shallow, palette.water, depth < 0.19 ? depth * 1.12 : 0.45 + depth * 0.71),
            0.96 + rand() * 0.08,
          )
      water.tri(color, a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
      if (d2 > 169 && rand() < (sea ? 0.052 : 0.134)) {
        const length = 0.09 + rand() * 0.45
        const glint = sea ? 0xaffff4 : mix(palette.shallow, 0xffffff, rand() * 0.66)
        water.tri(
          glint,
          X,
          Y + 0.017,
          Z,
          X + length,
          Y + 0.017,
          Z + 0.03,
          X - length * 0.4,
          Y + 0.017,
          Z + 0.054,
        )
      }
      if (!sea) shore(X, Y + 0.027, Z, bio, palette, depth)
      return
    }

    const trail = (a.trail + b.trail + c.trail) / 3
    const steep = Math.max(a.y, b.y, c.y) - Math.min(a.y, b.y, c.y) > 0.26
    const turf = a.turf
      .clone()
      .add(b.turf)
      .add(c.turf)
      .multiplyScalar((0.91 + rand() * 0.16) / 3)
    if (wet) turf.lerp(rgb(bio === 3 ? 0xffe6a3 : palette.edge), 0.8)
    else if (steep && trail > 1.53) turf.lerp(rgb(palette.stone), bio === 3 ? 0.23 : 0.63)
    ground.tri(turf, a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
    const r = rand()
    if (wet || steep) {
      if (r < 0.105 && trail > 1.53) bank(X, Y, Z, palette, bio, steep)
      else if (r < 0.34 && wet && bio === 5) reeds(X, Y, Z, palette)
      return
    }
    if (trail < 1.53 + rand() * 0.42) {
      // One inlaid stone per metre at most, with gaps for worn sections.
      const stepX = Math.floor(X),
        stepZ = Math.floor(Z)
      const tile = stepX + stepZ * SIDE
      if (
        trail < 0.93 &&
        !flagstones.has(tile) &&
        Math.abs(X - stepX - 0.5) < 0.18 &&
        Math.abs(Z - stepZ - 0.5) < 0.18
      ) {
        flagstones.add(tile)
        const tint = mix(palette.stone, 0xffe6bc, 0.48 + 0.4 * rand())
        const s = 0.24 + rand() * 0.15,
          rotation = rand() * 0.66
        plants.put('d6', shade(tint, 0.74), X, Y + 0.017, Z, s, 0.071, s * 0.82, 0, rotation)
        plants.put('d6', tint, X, Y + 0.056, Z, s * 0.98, 0.032, s * 0.8, 0, rotation, 0, 0.08)
      } else if (r < 0.44) {
        const s = 0.026 + rand() * 0.1
        plants.put(
          'gem',
          pick([0xffe8ae, 0xcfac80, palette.flower, 0xffe3ce]),
          X,
          Y + 0.024,
          Z,
          s,
          0.021,
          s * 0.61,
          0,
          rand() * TAU,
        )
      }
      return
    }
    const n = sin(X * 2 + Z) + sin(Z * 1.33 - X)
    if (bio === 3 && Y < 0 && r > 0.09) return
    if (r < 0.022) bank(X, Y, Z, palette, bio, false)
    else if (bio === 2 && r < 0.086) {
      plants.put(
        'gem',
        mix(palette.flower, 0xffffff, rand()),
        X,
        Y + 0.076,
        Z,
        0.083,
        0.1 + rand() * 0.28,
        0.092,
        0,
        0,
        rand() - 0.5,
      )
    } else if (bio === 1 && r < 0.2) {
      plants.put(
        'gem',
        pick([0xf78833, 0xc6443c, 0xfcd857]),
        X,
        Y + 0.019,
        Z,
        0.094,
        0.036,
        0.191,
        0,
        rand() * TAU,
      )
    } else if (bio === 5 && r < 0.065) reeds(X, Y, Z, palette)
    else if ((bio === 4 || bio === 3) && r < 0.064) {
      for (let k = -2; k <= 2; k++) {
        const t = 0.36 + rand() * 0.32,
          dx = sin(k * 0.64),
          dy = cos(k * 0.64)
        const tip = [X + t * dx, Y + t * dy, Z + sin(k) * t * 0.51]
        const tint = mix(palette.leaf, palette.grass, rand() * 0.42)
        for (const side of [-1, 1]) {
          plants.tri(
            side < 0 ? tint : shade(tint, 1.28),
            X,
            Y - 0.1,
            Z,
            ...tip,
            X + t * dx * 0.61 + side * dy * 0.12,
            Y + t * dy * 0.61 - side * dx * 0.12,
            Z + sin(k) * t * 0.35,
          )
        }
      }
    } else if (n > 0.02 && rand() < 0.057) flower(X, Y, Z, palette, bio)
    else if (bio === 2 ? n > 0.42 : n > -0.5 || rand() < 0.38) {
      const color = mix(palette.leaf, palette.grass, 0.27 + rand() * 0.7)
      const t = (0.07 + rand() * 0.23) * (0.74 + a.patch * 0.48 + n * 0.14)
      for (let k = -1; k <= 1; k++) {
        const p = X + k * 0.06
        plants.tri(
          shade(color, 0.8 + rand() * 0.72),
          p - 0.052,
          Y - 0.019,
          Z,
          p + 0.062,
          Y - 0.019,
          Z,
          p + k * t * 0.59 + 0.04,
          Y + t * (k ? 0.83 : 1.13),
          Z - 0.04,
        )
      }
    }
  }

  let previous
  for (let v = 0; v <= cells; v++) {
    const row = []
    for (let u = 0; u <= cells; u++) {
      row.push(vertex(u, v))
      if (!u || !v) continue
      const a = previous[u - 1],
        b = row[u - 1],
        c = row[u],
        d = previous[u]
      if (rand() < 0.5) {
        facet(a, b, c)
        facet(a, c, d)
      } else {
        facet(a, b, d)
        facet(b, c, d)
      }
    }
    previous = row
  }
  ground.mesh(area)
  plants.mesh(area, matte, false)
  water.mesh(area, unlit, false)
}
