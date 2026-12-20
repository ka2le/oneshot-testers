// First-person spell focus. Model space is in centimetres around the floating stone.
;(() => {
  const T = THREE,
    V = T.Vector3,
    tau = Math.PI * 2
  const { cos, sin, min, max } = Math
  const gold = 0xc98d49,
    gleam = 0xffd68c,
    bronze = 0x7d4428,
    wood = 0x422934
  const shade = 0x1e1927,
    hide = 0x352938,
    blue = 0x213447,
    light = 0x8cfff3

  // Batch by surface finish and joint, even for the fine wires and rings.
  class Surface {
    constructor() {
      this.positions = []
      this.colors = []
    }
    face(a, b, c, ca, cb = ca, cc = ca) {
      this.positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
      this.colors.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b)
    }
    finish(parent, specular, shininess) {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
      geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
      geometry.computeVertexNormals()
      const mat = specular
        ? new T.MeshPhongMaterial({ vertexColors: true, specular, shininess })
        : new T.MeshBasicMaterial({ vertexColors: true })
      const mesh = new T.Mesh(geometry, mat)
      parent.add(mesh)
      return mesh
    }
    // Sweep an elliptical section along a spine. Parallel transport keeps
    // the bevels coherent even around fingertips and curls of the branches.
    sweep(color, path, count = 8, twist = 0) {
      const points = path.map((p) => new V(...p))
      let normal = Math.abs(points[1].clone().sub(points[0]).normalize().x) > 0.9 ? new V(0, 0, 1) : new V(1, 0, 0)
      let last
      const palette = Array.from({ length: count }, (_, j) =>
        new T.Color(color).multiplyScalar(0.96 + 0.09 * cos(j * 7.8)),
      )
      for (let i = 0; i < points.length; i++) {
        const direction = points[min(points.length - 1, i + 1)]
          .clone()
          .sub(points[max(0, i - 1)])
          .normalize()
        normal.addScaledVector(direction, -direction.dot(normal)).normalize()
        const side = new V().crossVectors(direction, normal)
        const [, , , r, d = r] = path[i],
          row = []
        for (let j = 0; j < count; j++) {
          const a = (tau * j) / count + twist * i
          row.push(
            points[i]
              .clone()
              .addScaledVector(normal, r * cos(a))
              .addScaledVector(side, d * sin(a)),
          )
        }
        if (last)
          for (let j = 0; j < count; j++) {
            const k = (j + 1) % count
            if (path[i - 1][3]) this.face(last[j], last[k], row[j], palette[j])
            if (r) this.face(last[k], row[k], row[j], palette[j])
          }
        last = row
      }
    }
    band(color, y, r, h, depth = 0.12) {
      this.sweep(
        color,
        [
          [0, y - h / 2, 0, r - depth],
          [0, y - h * 0.26, 0, r],
          [0, y + h * 0.26, 0, r],
          [0, y + h / 2, 0, r - depth],
        ],
        14,
      )
    }
  }

  function crystal(surface, x, y, z, w, h, count, phase = 0) {
    const top = new V(x, y + h * 0.56, z),
      foot = new V(x, y - h * 0.44, z)
    const ring = (a, v, r) => new V(x + r * w * cos(a), y + v * h, z - r * w * sin(a))
    const color = (rgb, k) => new T.Color(rgb).multiplyScalar(k)
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count + phase,
        b = a + tau / count
      const l = ring(a, -0.135, 0.91),
        r = ring(b, -0.135, 0.91)
      const u = ring(a + 0.28, 0.166, 1),
        v = ring(b + 0.28, 0.166, 1)
      const shade = 0.91 + 0.36 * sin(i * 10.6)
      const sky = color(0x38ffb3, shade),
        mid = color(0x007da1, shade),
        hot = color(0xdcfff9, 1)
      surface.face(foot, r, l, hot, color(0x04b991, shade), mid)
      // Cut actual bevels into the girdle. Coplanar lines shimmer as it turns.
      const edge = l.clone().lerp(u, 0.043)
      const highlight = u.clone().lerp(v, 0.075)
      surface.face(l, r, edge, hot, sky, hot)
      surface.face(u, highlight, top, hot, sky, hot)
      surface.face(highlight, v, top, mid, sky, hot)
      if (w < 1) {
        surface.face(edge, r, u, sky, hot, mid)
        surface.face(u, r, v, hot, sky, color(0x09d1c9, shade))
        continue
      }
      const ridge = ring(a + 0.14 + Math.PI / count, 0, 1.035)
      surface.face(edge, r, ridge, color(0x008e87, shade), sky, hot)
      surface.face(r, v, ridge, hot, color(0x08a6b0, shade), mid)
      surface.face(v, u, ridge, color(0x037899, shade), sky, hot)
      surface.face(u, edge, ridge, hot, color(0x00daae, shade), sky)
    }
  }

  function carve(bark, metal, inlay) {
    bark.sweep(
      wood,
      [
        [0, -42, 0, 1.9],
        [0, -19, 0, 1.89],
        [0, -14, 0, 2.1],
        [0, -11, 0, 2.15],
        [0, -9, 0, 2.72],
        [0, -7.2, 0, 1.1],
        [0, -6, 0, 0],
      ],
      12,
      0.21,
    )
    for (let i = 0; i < 10; i++) {
      const wind = (j) => {
        const a = j * 0.12 + (i * tau) / 10,
          r = 1.86 + 0.31 * sin(j * 0.45)
        return [r * cos(a), -14 + j * 0.76, r * sin(a), 0.27 + 0.11 * sin(j * 0.46)]
      }
      bark.sweep(
        i % 2 ? 0x573331 : wood,
        Array.from({ length: 9 }, (_, j) => wind(j)),
        6,
        0.14,
      )
    }
    for (let i = 0; i < 5; i++) {
      const y = -16.3 + i * 0.79
      bark.band(i % 2 ? hide : 0x594040, y, 2.22, 0.85, 0.21)
    }
    // Interleaved leather and brass braid at the grip.
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const path = Array.from({ length: 10 }, (_, j) => {
          const a = i * 0.68 + dir * (j * 0.19 - 0.78)
          const r = 2.23 + dir * 0.04 * cos(a * 5 + j * 0.81)
          return [r * cos(a), -16.4 + j * 0.35, r * sin(a), 0.097]
        })
        metal.sweep(dir > 0 ? gold : bronze, path, 4)
      }
    }
    metal.band(gold, -12.7, 2.74, 1.06, 0.43)
    metal.band(bronze, -12.7, 2.78, 0.38)
    metal.band(gleam, -12.7, 2.82, 0.13)
    metal.band(gold, -11.72, 2.76, 0.48, 0.29)
    metal.band(gold, -10.97, 2.81, 0.24)
    // An enamel lozenge pinned over the knot of the wood.
    metal.sweep(
      gold,
      [
        [0, -12.1, 2.24, 0],
        [0, -9, 2.53, 1.7, 0.58],
        [0, -5.7, 1.22, 0],
      ],
      6,
    )
    bark.sweep(
      blue,
      [
        [0, -11.33, 2.62, 0],
        [0, -9, 2.94, 1.23, 0.54],
        [0, -6.58, 2, 0],
      ],
      6,
    )
    crystal(inlay, 0, -9.17, 3.44, 0.68, 2.62, 5)
    for (const s of [-1, 1]) {
      const mirror = (path) => path.map(([x, ...p]) => [x * s, ...p])
      const reach = s < 0 ? 1.35 : -0.33
      // Forked, ridged antlers, the two tips deliberately unequal.
      bark.sweep(
        wood,
        mirror([
          [0.64, -11.8, 0.4, 0.43],
          [1.56, -9.3, 0.51, 1.53],
          [3.8, -7.25, 0.25, 1.42],
          [5.3, -4.76, -0.3, 1.16],
          [5.88, -1.28, -0.48, 1.08],
          [5.67, 1.41, -0.09, 0.92],
          [5.13, 3.2, 0.26, 0.7],
          [5.09, 4.9 + reach, 0.54, 0.35],
          [5.85, 7.3 + reach, 0.58, 0],
        ]),
        8,
        0.12,
      )
      metal.sweep(
        gold,
        mirror([
          [1.25, -11.75, 1.88, 0],
          [2.67, -9.37, 1.72, 0.38],
          [4.67, -7.61, 1.03, 0.54],
          [5.52, -5.33, 0.75, 0.32],
          [5.74, -3.23, 0.63, 0],
        ]),
        6,
      )
      metal.sweep(
        gleam,
        mirror([
          [0.92, -7.32, 1.46, 0.06],
          [3.1, -6.05, 1.18, 0.19],
          [4.5, -4.62, 0.48, 0.23],
          [5, -2.61, 0.14, 0.12],
          [5.11, -0.69, 0.13, 0],
        ]),
        5,
      )
      metal.sweep(
        gold,
        mirror([
          [5.98, -3.76, 0.49, 0],
          [5.56, -1.93, 0.53, 0.41],
          [5.57, 0.28, 0.66, 0.54],
          [5.29, 1.74, 0.65, 0.56],
          [5.04, 3.47, 0.69, 0.66],
          [5.05, 4.98 + reach, 0.61, 0.48],
          [5.89, 7.42 + reach, 0.59, 0],
        ]),
        7,
      )
      metal.sweep(
        gold,
        mirror([
          [5.94, -1.3, -0.24, 0.72],
          [6.79, 0.31, -0.36, 0.74],
          [7.6, 1.2, -0.63, 0.44],
          [7.94, 2.93, -0.7, 0],
        ]),
        6,
      )
      metal.sweep(
        gold,
        mirror([
          [3.28, -7.56, -0.56, 0.95],
          [5.88, -5.78, -1.01, 1.03],
          [7.58, -4.76, -1.1, 0.69],
          [8.93, -2.44, -0.89, 0],
        ]),
        7,
      )
      bark.sweep(
        blue,
        mirror([
          [5.49, -5.57, -0.14, 0],
          [7.13, -4.86, -0.41, 0.45, 0.28],
          [8.52, -3.18, -0.78, 0],
        ]),
        5,
      )
      inlay.sweep(
        light,
        mirror([
          [1.4, -9.01, 2.26, 0],
          [3.69, -7.84, 1.65, 0.135],
          [5.36, -5.62, 0.88, 0.084],
          [5.88, -3.3, 0.61, 0],
        ]),
        4,
      )
      // Precious-metal leaf veins and droplets around the crystal.
      inlay.sweep(
        light,
        mirror([
          [5.08, 0.32, 0.94, 0],
          [5.13, 1.83, 1.2, 0.21],
          [5.01, 3.73, 1.3, 0],
        ]),
        5,
      )
      metal.sweep(
        gold,
        mirror([
          [1.17, -8.66, 0.25, 0.58],
          [2.52, -6.7, 0.45, 0.67],
          [2.91, -4.85, 0.69, 0.37],
          [2.62, -3.62, 0.77, 0],
        ]),
        6,
      )
      // Gilt leaves rise from the branch joints. The dark enamel stripe
      // keeps the individual barbs legible against bright forest fog.
      for (const [x, y, z, width, length] of [
        [5.93, -3.4, 0.04, 1.65, 2.66],
        [5.34, 1.42, 0.05, 1.41, 3.11 + 0.46 * reach],
      ]) {
        metal.sweep(
          gold,
          mirror([
            [x - 0.22, y - 0.83, z, 0],
            [x + width * 0.59, y + length * 0.32, z, 0.61, 0.27],
            [x + width, y + length, z + 0.25, 0],
          ]),
          6,
        )
        bark.sweep(
          0x10615c,
          mirror([
            [x + 0.18, y - 0.1, z + 0.12, 0],
            [x + width * 0.59, y + length * 0.33, z + 0.21, 0.36, 0.19],
            [x + width * 0.92, y + length * 0.86, z + 0.25, 0],
          ]),
          5,
        )
      }
      // Carved outer edge and a smaller nested prong at the base.
      metal.sweep(
        gleam,
        mirror([
          [5.53, -3.07, 0.65, 0],
          [6.69, -1.27, 0.14, 0.17],
          [6.43, 1.27, 0.27, 0.11],
          [5.43, 3.61, 0.51, 0],
        ]),
        5,
      )
      metal.sweep(
        gold,
        mirror([
          [2.26, -6.94, 0.37, 0.39],
          [1.32, -5.84, 0.36, 0.25],
          [1.28, -4.7, 0.11, 0],
        ]),
        6,
      )
    }
  }

  // A broken aureole sits in a second plane behind the stone.
  function aureole(surface) {
    for (const s of [-1, 1]) {
      const arc = (a, r, w) => [s * cos(a) * r, sin(a) * r * 1.33, -1.32, w]
      for (const d of [-1, 1]) {
        const path = Array.from({ length: 10 }, (_, j) =>
          arc(d * (0.13 + j * 0.145), 4.12, j === 9 ? 0 : 0.108 + 0.031 * cos(j * 0.7)),
        )
        surface.sweep(gleam, path, 4)
        surface.sweep(gold, [arc(d * 0.31, 4.1, 0), arc(d * 0.52, 4.18, 0.16), arc(d * 0.82, 4.62, 0)], 4)
      }
      surface.sweep(
        gold,
        [
          [s * 4.06, -1.39, -1.32, 0],
          [s * 4.12, 0, -1.32, 0.58, 0.29],
          [s * 4.06, 1.39, -1.32, 0],
        ],
        4,
      )
      crystal(surface, s * 4.12, 0, -1.02, 0.35, 1.64, 5)
    }
  }

  function hand(leather, metal) {
    // A fitted riding glove, with the thumb crossing the index finger.
    leather.sweep(
      hide,
      [
        [3.5, -16.65, 0, 0],
        [3.27, -17.84, 0, 1.78, 2.6],
        [3.22, -20.4, 0, 2.41, 3.56],
        [3.09, -23.48, 0.61, 2.41, 3.21],
        [3.92, -24.83, 2.02, 2.58, 3.22],
        [4.5, -25.9, 5.19, 3.24, 3.39],
      ],
      10,
    )
    for (let i = 0; i < 4; i++) {
      const y = -17.77 - i * 2.08,
        r = 1.13 - 0.068 * i,
        x = -2.51 + 0.16 * i
      leather.sweep(
        i % 2 ? hide : 0x402d37,
        [
          [3, y + 0.48, -1.8, r],
          [1, y + 0.36, -2.56, r],
          [-1.25, y + 0.24, -2.55, r],
          [x, y, -1.54, r],
          [x - 0.2, y - 0.12, 0.62, r],
          [x + 0.66, y - 0.21, 1.95, r],
          [x + 2.25, y - 0.23, 2.68, r * 0.84],
          [x + 3.1, y - 0.09, 2.52, 0],
        ],
        8,
      )
      leather.sweep(
        blue,
        [
          [x - 0.23, y, -1.6, r * 0.9],
          [x - 0.45, y, 0.04, r],
          [x + 0.07, y - 0.14, 1.7, r * 0.97],
          [x + 0.68, y - 0.22, 2.35, r * 0.78],
          [x + 0.94, y - 0.22, 2.45, 0],
        ],
        6,
      )
      metal.sweep(
        i % 2 ? bronze : gold,
        [
          [x - 0.28, y + 0.06, 1.4, r],
          [x - 0.19, y + 0.02, 1.61, r * 1.07],
          [x - 0.06, y - 0.02, 1.8, r],
        ],
        7,
      )
      // Separate plates over the distal joints. Keep the fingertip soft.
      leather.sweep(
        0x384655,
        [
          [x + 0.18, y - 0.17, 2.67, 0],
          [x + 1.04, y - 0.23, 3.19, 0.49, r * 0.83],
          [x + 1.86, y - 0.23, 3.41, 0.34, r * 0.68],
          [x + 2.28, y - 0.23, 3.25, 0],
        ],
        6,
      )
      metal.sweep(
        gold,
        [
          [x + 0.12, y - 0.07, 2.62, 0],
          [x + 0.95, y - 0.14, 3.72, 0.16],
          [x + 1.89, y - 0.2, 3.81, 0],
        ],
        5,
      )
    }
  }

  function thumb(surface) {
    surface.sweep(
      0x503539,
      [
        [3.47, -22.6, 1.44, 0.93],
        [3.14, -20.47, 2.7, 1.66],
        [2.05, -18.48, 3.18, 1.54],
        [0.58, -17.13, 3.41, 1.39],
        [-1.54, -16.67, 3.1, 1.23],
        [-2.32, -16.89, 2.62, 0.76],
        [-2.65, -17.18, 2.24, 0],
      ],
      9,
    )
    surface.sweep(
      blue,
      [
        [3.65, -21.58, 2.97, 0.47],
        [3.49, -20.09, 3.24, 1.59],
        [2.11, -18.32, 3.63, 1.61],
        [0.45, -16.88, 3.76, 1.11],
        [-0.2, -16.6, 4.02, 0],
      ],
      8,
    )
    surface.sweep(
      gold,
      [
        [0.28, -16.9, 3.81, 1.09],
        [0.53, -17.09, 3.89, 1.38],
        [0.86, -17.21, 3.82, 1.36],
        [1.02, -17.44, 3.65, 1.22],
      ],
      8,
    )
    surface.sweep(
      gold,
      [
        [3.74, -21.47, 3.62, 0],
        [3.16, -19.9, 4.7, 0.28],
        [2.29, -18.69, 5.05, 0.46],
        [1.05, -17.37, 4.89, 0],
      ],
      5,
    )
    surface.sweep(
      gleam,
      [
        [0.79, -16.38, 4.77, 0],
        [0.55, -17.11, 5.19, 0.55, 0.29],
        [0.06, -17.78, 4.69, 0],
      ],
      6,
    )
    crystal(surface, 0.55, -17.13, 5.39, 0.29, 1.14, 5)
  }

  function bracer(surface) {
    surface.sweep(
      shade,
      [
        [4, -23.6, 2.98, 3.21],
        [4.94, -25.21, 5.48, 3.86],
        [6.25, -27.26, 8.35, 4.23],
        [11.28, -34.17, 20, 5.7],
        [19.1, -48.9, 37, 8.2],
      ],
      12,
    )
    surface.sweep(
      blue,
      [
        [4, -23.94, 3.58, 3.31],
        [4.53, -24.69, 4.79, 4.42],
        [5.53, -26.18, 7.13, 4.03],
        [8.36, -30.33, 13.47, 5.02],
      ],
      12,
    )
    for (const [x, y, z, r] of [
      [4.39, -24.47, 4.41, 4.32],
      [5.43, -26.02, 6.86, 4.11],
    ]) {
      surface.sweep(
        gold,
        [
          [x - 0.13, y + 0.19, z - 0.32, r - 0.32],
          [x, y, z, r + 0.21],
          [x + 0.23, y - 0.33, z + 0.49, r + 0.21],
          [x + 0.36, y - 0.52, z + 0.81, r - 0.3],
        ],
        12,
      )
    }
    // Bezel on the near side of the cuff, following the slope of the wrist.
    const bezel = new V(1.45, -23.48, 8.19)
    const axis = new V(0.44, -0.54, 0.72).normalize()
    const transverse = new V(-0.56, -0.81, -0.26).normalize()
    const outward = new V().crossVectors(transverse, axis).normalize()
    const set = (color, along, across, lift, depth) => {
      const center = bezel.clone().addScaledVector(outward, lift)
      const peak = center.clone().addScaledVector(outward, depth)
      const corners = [axis, transverse, axis, transverse].map((v, i) =>
        center.clone().addScaledVector(v, (i % 2 ? across : along) * (i < 2 ? 1 : -1)),
      )
      for (let i = 0; i < 4; i++) {
        const tint = new T.Color(color).multiplyScalar(0.76 + 0.33 * cos(1.6 * i))
        surface.face(corners[(i + 1) % 4], corners[i], peak, tint)
      }
    }
    set(gleam, 2.31, 1.6, -0.15, 0.88)
    set(blue, 1.67, 1.15, 0.18, 0.65)
    set(light, 1.15, 0.74, 0.5, 0.5)
    const origin = new V(4.53, -24.69, 4.79)
    function point(t, a, r, w, d) {
      const v = origin.clone().addScaledVector(axis, t)
      v.addScaledVector(outward, r * cos(a)).addScaledVector(transverse, r * sin(a))
      return [v.x, v.y, v.z, w, d]
    }
    // Scalloped plates on the outside of the forearm, each with a
    // gold spine, like the leaves at the crown of the focus.
    for (const a of [-1.46, -0.75, -0.04, 0.67]) {
      surface.sweep(
        0x25445a,
        [
          point(1.8, a, 3.9, 0),
          point(4.1, a, 4.34, 1.49, 0.54),
          point(7.9, a, 4.69, 1.17, 0.42),
          point(11.9, a, 5.18, 0),
        ],
        6,
      )
      surface.sweep(
        gold,
        [point(2.4, a, 4.23, 0), point(4.5, a, 4.81, 0.36), point(7.9, a, 5.04, 0.15), point(11.5, a, 5.28, 0)],
        5,
      )
    }
  }

  function glowTexture() {
    const el = document.createElement('canvas')
    el.width = el.height = 128
    const g = el.getContext('2d')
    const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [p, a] of [
      [0, 1],
      [0.14, 0.79],
      [0.3, 0.37],
      [0.52, 0.112],
      [0.75, 0.039],
      [1, 0],
    ]) {
      gradient.addColorStop(p, 'rgba(255,255,255,' + a + ')')
    }
    g.fillStyle = gradient
    g.fillRect(0, 0, 128, 128)
    return new T.CanvasTexture(el)
  }
  // Keep the modelling coordinates common to both sides of each joint.
  function pivot(parent, x, y, z) {
    const joint = new T.Group()
    const model = new T.Group()
    joint.position.set(x, y, z)
    model.position.set(-x, -y, -z)
    parent.add(joint)
    joint.add(model)
    return { joint, model }
  }

  // Closed-form critically damped response to angular velocity. Mouse
  // deltas are accumulated over a frame, so filter their rate.
  function inertia() {
    let value = 0,
      speed = 0
    return (dt, delta) => {
      if (dt <= 0) return value
      const target = Math.tanh(delta / (dt * 2.8))
      const deltaX = value - target
      const c = speed + 24 * deltaX
      const decay = Math.exp(-24 * dt)
      value = target + (deltaX + c * dt) * decay
      speed = (speed - 24 * c * dt) * decay
      return value
    }
  }

  window.makeFocus = function makeFocus() {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(36, 1, 1, 1000)
    const frame = new T.Group(),
      gem = new T.Group()
    scene.add(frame)
    const wrist = pivot(frame, 4, -24, 3.5)
    const grip = pivot(wrist.model, 3, -20.6, 3.1)
    const staff = wrist.model
    staff.add(gem)
    const bark = new Surface(),
      metal = new Surface(),
      inlay = new Surface()
    carve(bark, metal, inlay)
    hand(bark, metal)
    bark.finish(staff, 0x3f3a48, 34)
    metal.finish(staff, 0xffdb9c, 23)
    const enamel = inlay.finish(staff)
    const sleeve = new Surface(),
      finger = new Surface(),
      wire = new Surface()
    bracer(sleeve)
    sleeve.finish(frame, 0x997861, 31)
    thumb(finger)
    finger.finish(grip.model, 0x534545, 38)
    aureole(wire)
    const halo = wire.finish(staff)
    const jewel = new Surface()
    crystal(jewel, 0, 0, 0, 2.58, 10.32, 7)
    jewel.finish(gem)

    const dust = new Surface()
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        r = 4 + 0.91 * cos(15 * i)
      crystal(dust, r * cos(a), sin(7 * i) * 5, r * sin(a), 0.11 + 0.054 * cos(i), 0.58 + 0.29 * sin(i), 4)
    }
    const motes = dust.finish(staff)
    const orb = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTexture(),
        color: 0x51ffdb,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    orb.position.z = 3.2
    staff.add(orb)
    const sky = new T.HemisphereLight(0xfffaf0, 0x9bc4ff, 1.5)
    const key = new T.DirectionalLight(0xffe6bf, 2.12)
    key.position.set(-5, 8, 2)
    const rim = new T.PointLight(0x40ffeb, 100, 28, 1.6)
    rim.position.set(0, 0, 2.5)
    scene.add(sky, key)
    staff.add(rim)
    const tip = new T.Vector2(),
      pos = new V()
    const turn = inertia(),
      lean = inertia(),
      ice = new T.Color(0x51ffdb),
      sun = new T.Color(0xffc634)
    let ready = 0,
      charged = 0,
      elapsed = 0,
      pace = 0,
      bob = 0,
      spin = 0
    function update(dt, time, aspect, move, shot, yaw, pitch, aimed, step, surge = 0) {
      if (camera.aspect !== aspect) {
        camera.aspect = aspect
        camera.updateProjectionMatrix()
      }
      const portrait = max(0, min(1, (1.48 - aspect) / 1.02))
      const h = max(59 + 18 * portrait, 47 / aspect)
      const w = h * aspect
      // The crystal flashes immediately. The palm catches the impulse,
      // rocks back on the wrist, then settles through the resting pose.
      // Finish the return stroke before even the faster surge recast.
      const returnStroke = T.MathUtils.smoothstep(shot, 0.23, 0.52)
      const kick = 2.7 * sin((1 - shot) * tau) * sin(shot * Math.PI) * shot * shot * returnStroke
      const flash = shot * shot
      elapsed = elapsed ? elapsed + dt : time
      pace = step ?? pace + dt * 10.6 * move
      bob += (move - bob) * (1 - Math.exp(-dt * 13))
      ready += ((aimed ? 1 : 0) - ready) * (1 - Math.exp(-dt * 12))
      charged += (min(1, max(0, surge * 2.5)) - charged) * (1 - Math.exp(-dt * 16))
      const sway = turn(dt, yaw),
        tilt = lean(dt, pitch)
      const breath = sin(elapsed * 1.71) + 0.21 * sin(elapsed * 3.42 - 0.7)
      const weight = bob * (1 - ready * 0.38)
      const stride = weight * sin(pace - 0.48),
        lift = weight * sin(pace * 2 - 0.44)
      frame.position.set(
        w * (0.22 + 0.031 * portrait) + 0.24 * sin(elapsed * 1.16) + 0.56 * stride - 0.69 * sway - 0.25 * ready,
        -h * (0.084 + 0.103 * portrait) + 0.36 * breath + 0.32 * lift - 0.57 * tilt + 0.32 * ready + 0.6 * kick,
        -h / (2 * Math.tan(Math.PI / 10)) + 1.63 * kick + 0.45 * stride - 0.52 * ready,
      )
      frame.rotation.set(
        -0.31 + 0.037 * tilt + 0.022 * kick - 0.009 * breath,
        -0.16 + 0.065 * sway + 0.017 * stride,
        0.36 - 0.19 * portrait + 0.038 * sway + 0.017 * stride,
        'ZXY',
      )
      wrist.joint.rotation.set(
        0.074 * kick - 0.013 * lift + 0.021 * tilt,
        0.043 * sway + 0.019 * sin(elapsed * 1.33) + 0.062 * kick,
        0.04 * kick + 0.016 * sway - 0.012 * stride + 0.009 * ready,
      )
      grip.joint.rotation.set(0.055 * kick - 0.034 * ready, 0, 0.022 * breath - 0.053 * ready + 0.14 * kick)
      const pulse = sin(elapsed * 2.82)
      spin += dt * (0.73 + ready * 0.46 + kick * 6.7 + 1.65 * charged)
      gem.rotation.y = spin
      gem.position.y = 0.32 * pulse + 0.28 * kick
      gem.scale.setScalar(1 + 0.032 * pulse + 0.046 * ready - 0.073 * kick)
      halo.rotation.set(0.17 * cos(elapsed * 1.34), 0.27 * sin(elapsed * 1.04), 0.11 * pulse - 0.38 * kick)
      halo.position.y = gem.position.y * 0.72
      halo.scale.setScalar(1 + 0.14 * kick + 0.047 * charged)
      motes.rotation.y = -spin * 1.26
      motes.position.y = 0.83 * sin(elapsed * 1.6)
      motes.scale.setScalar(1 + kick * 0.53)
      enamel.material.color.setScalar(0.85 + ready * 0.42 + flash * 1.75)
      orb.material.color.lerpColors(ice, sun, charged)
      rim.color.copy(orb.material.color)
      orb.position.y = rim.position.y = gem.position.y
      orb.scale.setScalar(23 + pulse * 1.3 + 2.8 * ready + flash * 12)
      orb.material.opacity = 0.44 + ready * 0.16 + flash * 0.57
      rim.intensity = 98 + pulse * 12 + ready * 27 + flash * 256
      gem.getWorldPosition(pos).project(camera)
      tip.set(pos.x, pos.y)
    }
    return { scene, camera, tip, update }
  }
})()
