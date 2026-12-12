'use strict'
const ink = 0x292039,
  coal = 0x342739,
  hood = 0xf55436,
  silk = 0xffb534,
  leather = 0x753e33
function eyes(o, y, z, sep, color = 0xfff1a3, size = 0.06) {
  const lights = new Batch()
  for (const s of [-1, 1]) {
    lights.put('i1', color, s * sep, y, z, size, size * 1.89, size * 0.55, 0, 0, s * 0.035)
  }
  lights.mesh(o, unlit, false)
}
function heroModel(o) {
  const body = group(o),
    m = new Batch(random(16)),
    feet = []
  for (const s of [-1, 1]) {
    const boot = group(body, s * 0.18, 0.36, 0),
      b = new Batch()
    b.put('d7', ink, 0, -0.1, 0, 0.125, 0.32, 0.13)
    b.box(leather, 0, -0.23, 0.045, 0.268, 0.214, 0.36)
    b.box(brass, 0, -0.145, 0.04, 0.274, 0.049, 0.368)
    b.mesh(boot)
    feet.push(boot)
    m.put('i1', 0x28495c, s * 0.355, 0.743, 0.035, 0.157, 0.246, 0.174)
    m.put('i1', leather, s * 0.436, 0.623, 0.191, 0.144, 0.14, 0.13)
    m.put('gem', silk, s * 0.393, 0.846, 0.07, 0.17, 0.12, 0.17)
  }
  m.put('d8', 0x306277, 0, 0.627, 0, 0.325, 0.493, 0.264)
  m.put('c9', 0x275168, 0, 0.689, 0, 0.47, 0.68, 0.362)
  m.box(leather, 0, 0.602, 0, 0.683, 0.109, 0.57)
  m.box(brass, 0, 0.605, 0.298, 0.153, 0.127, 0.046)
  m.put('i1', 0xc82724, 0, 0.979, 0, 0.518, 0.211, 0.469)
  m.put('i1', hood, 0, 1.052, 0.049, 0.514, 0.186, 0.48)
  m.put('gem', brass, 0, 0.944, 0.504, 0.124, 0.168, 0.08)
  m.put('gem', 0x4eedcb, 0, 0.954, 0.571, 0.067, 0.098, 0.049)
  // The deep hood and its sunlit piping surround a tiny, luminous face.
  m.put('i1', hood, 0, 1.515, -0.047, 0.687, 0.681, 0.622, 0, 0.15, 0, 0.17)
  m.put('i1', silk, 0, 1.517, 0.261, 0.581, 0.525, 0.44)
  m.put('i1', 0x531e35, 0, 1.5, 0.332, 0.55, 0.49, 0.441)
  m.put('i1', ink, 0, 1.51, 0.381, 0.506, 0.453, 0.45)
  eyes(body, 1.592, 0.794, 0.186, 0xffed8e, 0.06)
  m.rod(0xe83e21, 0, 1.81, -0.19, -0.17, 2.035, -0.79, 0.366, 7, true)
  for (const s of [-1, 1]) {
    m.put('gem', hood, s * 0.46, 1.93, -0.083, 0.174, 0.365, 0.202, -0.24, 0, -s * 0.43)
    m.put('gem', silk, s * 0.49, 1.99, 0.008, 0.077, 0.226, 0.139, -0.24, 0, -s * 0.43)
  }
  m.put('gem', silk, 0, 1.984, 0.441, 0.14, 0.205, 0.068)
  m.put('gem', 0x4ca993, 0, 1.995, 0.502, 0.069, 0.11, 0.041)
  m.rod(0x447566, 0, 2.06, 0, 0.075, 2.44, -0.095, 0.032)
  m.put('gem', 0x91ce49, 0.193, 2.41, -0.09, 0.139, 0.294, 0.078, 0, 0, -1.03)
  m.put('gem', 0x76b848, -0.087, 2.34, -0.09, 0.11, 0.249, 0.087, 0, 0, 1.09)
  // Travel satchel with a rolled blanket and the same clasp as the hood.
  m.box(leather, 0, 0.65, -0.37, 0.65, 0.54, 0.37)
  m.box(0xc26436, 0, 0.66, -0.52, 0.59, 0.44, 0.17)
  m.box(0xe59545, 0, 0.76, -0.57, 0.63, 0.21, 0.12)
  m.put('gem', brass, 0, 0.65, -0.65, 0.095, 0.115, 0.042)
  m.put('gem', 0x4eedcb, 0, 0.65, -0.684, 0.054, 0.072, 0.027)
  m.rod(0x43ac9a, -0.41, 0.91, -0.47, 0.41, 0.91, -0.47, 0.118, 9)
  for (const s of [-1, 1]) {
    m.rod(leather, s * 0.18, 0.91, -0.47, s * 0.25, 0.91, -0.47, 0.128, 9)
    m.box(leather, s * 0.216, 0.74, -0.636, 0.07, 0.17, 0.033)
    m.box(brass, s * 0.216, 0.699, -0.656, 0.08, 0.055, 0.023)
  }
  m.mesh(body)
  const scarf = group(body, -0.28, 1.026, -0.156),
    fabric = new Batch()
  fabric.box(hood, 0, 0.045, -0.43, 0.26, 0.079, 0.88, 0.13)
  fabric.box(0xd3362d, 0, 0.005, -1.13, 0.263, 0.077, 0.66, -0.3)
  fabric.box(silk, 0, -0.039, -1.292, 0.275, 0.089, 0.083, -0.3)
  fabric.mesh(scarf)
  return { body, feet, scarf }
}
function forestCreature(body, type, hue, petal) {
  const m = new Batch(random(27 + type)),
    boss = type === 4,
    fox = type === 3
  const feet = []
  if (type) {
    for (const s of [-1, 1]) {
      const foot = group(body, s * 0.24, 0.32, 0),
        p = new Batch()
      for (const z of [-0.25, 0.25]) p.put('i0', coal, 0, -0.147, z, 0.163, 0.215, 0.178)
      p.mesh(foot)
      feet.push(foot)
      m.put('gem', hue, s * 0.405, 1.09, 0.043, 0.19, 0.484, 0.194, -0.22, 0, -s * 0.47)
      m.put('gem', petal, s * 0.44, 1.19, 0.118, 0.112, 0.29, 0.131, -0.22, 0, -s * 0.47)
    }
    m.put('i1', hue, 0, 0.585, -0.252, 0.53, 0.48, 0.682, 0, 0, 0, 0.28)
    m.put('gem', hue, 0, 0.87, -0.997, 0.276, 0.617, 0.319, -0.99)
    m.put('gem', petal, 0, 1.132, -1.416, 0.165, 0.335, 0.167, -0.98)
  }
  m.put(
    'i1',
    hue,
    0,
    type ? 0.796 : 0.511,
    type ? 0.268 : 0,
    0.604,
    type ? 0.508 : 0.585,
    0.53,
    0,
    0.1,
    0,
    0.18,
  )
  const h = type ? 0.815 : 0.535,
    z = type ? 0.6 : 0.3
  m.put('i1', ink, 0, h, z, 0.48, 0.353, 0.294)
  eyes(body, h + 0.054, z + 0.28, 0.166, fox ? 0xffefa3 : 0xffbd66, 0.055)
  for (const s of [-1, 1]) {
    m.put('gem', 0xfff1d7, s * 0.19, h - 0.147, z + 0.234, 0.051, 0.098, 0.051)
    m.put('gem', type ? petal : 0x67c783, s * 0.265, h + 0.56, 0.047, 0.155, 0.367, 0.151, 0, 0, -s * 1.17)
    if (!type) m.put('i0', 0x703e90, s * 0.298, 0.117, 0.13, 0.194, 0.154, 0.237)
    if (boss) {
      m.rod(0xe9ba64, s * 0.22, 1.04, 0.17, s * 0.59, 1.83, -0.11, 0.091)
      m.rod(0xffde8a, s * 0.585, 1.78, -0.11, s * 0.435, 2.18, -0.13, 0.1, 5, true)
      m.rod(0xffde8a, s * 0.453, 1.52, -0.04, s * 0.956, 1.943, -0.14, 0.093, 5, true)
    }
  }
  if (type !== 2)
    for (let i = 0; i < 5; i++) {
      const a = (TAU * i) / 5
      m.put('i0', petal, 0.163 * sin(a), h + 0.726 + 0.134 * cos(a), 0.16, 0.145, 0.16, 0.117, 0, 0, -a)
    }
  m.put('gem', type === 2 ? petal : 0xffde60, 0, h + 0.737, 0.227, 0.122, 0.125, 0.111)
  m.mesh(body)
  return feet
}

// Keep each foot separate from the body so it can swing from its joint.
function animalFeet(body, spread, y, build) {
  return [-1, 1].map((s) => {
    const foot = group(body, s * spread, y, 0),
      b = new Batch()
    build(b, s)
    b.mesh(foot)
    return foot
  })
}

function cloverHare(body, hue, accent) {
  const m = new Batch()
  m.put('i1', hue, 0, 0.58, -0.12, 0.47, 0.5, 0.5)
  m.put('i1', 0xfff0cc, 0, 0.53, 0.12, 0.36, 0.4, 0.35)
  m.put('i1', 0xfff9df, 0, 0.61, -0.66, 0.28, 0.28, 0.24)
  m.put('i1', hue, 0, 0.97, 0.22, 0.58, 0.47, 0.53)
  m.put('i1', ink, 0, 1, 0.54, 0.47, 0.344, 0.276)
  eyes(body, 1.04, 0.802, 0.163, 0xffdd85, 0.062)
  for (const s of [-1, 1]) {
    m.put('i1', hue, s * 0.344, 1.55, -0.015, 0.186, 0.596, 0.163, -0.36, 0, -s * 0.34)
    m.put('i1', accent, s * 0.364, 1.61, 0.06, 0.105, 0.434, 0.114, -0.36, 0, -s * 0.34)
    m.put('i1', hue, s * 0.333, 0.4, -0.211, 0.261, 0.29, 0.32)
    m.put('i0', accent, s * 0.302, 0.93, 0.75, 0.074, 0.041, 0.043)
    m.put('i0', hue, s * 0.303, 0.482, 0.344, 0.125, 0.182, 0.139, -0.57)
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.54
    m.put(
      'i0',
      i % 2 ? 0x85d953 : 0x53b873,
      0.129 * sin(a),
      1.4 + 0.116 * cos(a),
      0.4,
      0.122,
      0.15,
      0.066,
      0,
      0,
      -a,
    )
  }
  m.put('gem', 0xffdc46, 0, 1.4, 0.46, 0.083, 0.093, 0.05)
  m.mesh(body)
  return animalFeet(body, 0.29, 0.27, (b) => {
    b.put('i1', hue, 0, -0.123, 0.09, 0.188, 0.161, 0.33)
  })
}

function mantleback(body, hue, accent) {
  const m = new Batch(random(194))
  m.put('i1', hue, 0, 0.55, -0.19, 0.674, 0.55, 0.83)
  m.put('i1', hue, 0, 0.569, 0.511, 0.5, 0.415, 0.434)
  m.put('i1', ink, 0, 0.61, 0.761, 0.458, 0.294, 0.224)
  eyes(body, 0.67, 0.971, 0.171, 0xffdd89)
  m.put('i1', mix(hue, 0xffcd94, 0.36), 0, 0.452, 0.993, 0.243, 0.157, 0.13)
  for (const s of [-1, 1]) {
    m.put('i0', ink, s * 0.082, 0.482, 1.11, 0.036, 0.054, 0.026)
    m.put('i0', hue, s * 0.493, 0.72, 0.549, 0.175, 0.243, 0.118, 0, 0, s * 0.69)
    m.put('i0', accent, s * 0.529, 0.736, 0.618, 0.104, 0.141, 0.07, 0, 0, s * 0.69)
  }
  m.rock(0x50964c, 0, 0.907, -0.229, 0.75, 0.38, 0.84, 1)
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10
    m.rock(
      i % 2 ? 0x9fc951 : 0x67b35f,
      0.542 * cos(a),
      0.96,
      -0.24 + 0.617 * sin(a),
      0.26,
      0.187 + m.rand() * 0.097,
      0.208,
    )
  }
  for (const [x, z, h, r] of [
    [-0.134, -0.35, 1.474, 0.321],
    [0.307, -0.19, 1.309, 0.221],
    [-0.388, 0.041, 1.227, 0.163],
  ]) {
    m.drum(6, 0xffecbb, x, h - 0.161, z, r * 0.326, 0.41)
    m.put('i1', 0xffdcad, x, h - 0.048, z, r, r * 0.287, r)
    m.put('i1', accent, x, h, z, r, r * 0.587, r)
    for (let i = 0; i < 3; i++)
      m.put(
        'i0',
        0xfff4c9,
        x + r * cos(i * 2.1) * 0.49,
        h + r * 0.46,
        z + r * sin(i * 2.1) * 0.49,
        r * 0.194,
        r * 0.117,
        r * 0.193,
      )
  }
  m.mesh(body)
  return animalFeet(body, 0.353, 0.34, (b) => {
    for (const z of [-0.549, 0.279]) b.put('i1', coal, 0, -0.12, z, 0.193, 0.252, 0.202)
  })
}

function steamMoth(body, hue, accent) {
  const m = new Batch()
  m.put('i1', hue, 0, 0.77, -0.32, 0.266, 0.276, 0.595, -0.13)
  m.put('i1', accent, 0, 0.682, -0.71, 0.206, 0.233, 0.317, -0.13)
  m.put('i1', 0xffedc4, 0, 0.835, 0.095, 0.473, 0.37, 0.431)
  m.put('i1', hue, 0, 1.004, 0.316, 0.423, 0.398, 0.4)
  m.put('i1', ink, 0, 1.016, 0.561, 0.37, 0.298, 0.213)
  eyes(body, 1.04, 0.759, 0.141, 0xffed98, 0.053)
  const wings = [-1, 1].map((s) => {
    m.rod(coal, s * 0.101, 1.29, 0.341, s * 0.31, 1.55, 0.281, 0.031, 5)
    m.put('i0', 0xffed98, s * 0.31, 1.55, 0.281, 0.076, 0.097, 0.076)
    const wing = group(body, s * 0.184, 0.942, -0.104),
      w = new Batch()
    // Paired eyespots sit above the wing plates and fold with their hinge.
    for (const front of [true, false]) {
      const x = s * (front ? 0.566 : 0.413),
        z = front ? 0.188 : -0.412,
        a = s * (front ? -0.455 : 0.658),
        w0 = front ? 0.668 : 0.521
      w.put('i1', ink, x, 0, z, w0, 0.078, 0.371, 0, a)
      w.put('i1', hue, x * 0.935, 0.032, z, w0 * 0.91, 0.075, 0.326, 0, a)
      w.put('gem', accent, x * 0.718, 0.071, z * 0.8, w0 * 0.7, 0.061, 0.245, 0, a)
      w.put('i1', ink, x * 1.27, 0.097, z * 1.27, 0.178, 0.036, 0.164, 0, a)
      w.put('i1', 0xffefc6, x * 1.27, 0.12, z * 1.27, 0.089, 0.03, 0.093, 0, a)
    }
    w.mesh(wing)
    wing.rotation.z = s * 0.36
    return wing
  })
  m.mesh(body)
  return wings
}

function thresholdHeron(body, hue, accent) {
  const m = new Batch(),
    ivory = 0xffefdb
  m.put('i1', ivory, 0, 0.815, -0.15, 0.469, 0.427, 0.627)
  m.put('i1', ivory, 0, 1.15, 0.189, 0.275, 0.49, 0.295, -0.12)
  m.put('i1', hue, 0, 1.507, 0.294, 0.44, 0.395, 0.447)
  m.put('i1', ink, 0, 1.498, 0.55, 0.401, 0.288, 0.254)
  eyes(body, 1.556, 0.789, 0.168, 0xffefb5, 0.055)
  m.rod(0xe48936, 0, 1.352, 0.655, 0, 1.313, 1.263, 0.164, 5, true)
  m.rod(0xffc333, 0, 1.397, 0.722, 0, 1.313, 1.267, 0.125, 5, true)
  for (const s of [-1, 1]) {
    m.put('gem', accent, s * 0.108, 1.816, 0.064, 0.107, 0.413, 0.115, -1.014, 0, -s * 0.412)
    m.put('i1', hue, s * 0.35, 0.853, -0.219, 0.239, 0.363, 0.565, -0.088)
    for (let j = 0; j < 3; j++)
      m.put(
        'gem',
        j === 1 ? hue : accent,
        s * (0.454 - j * 0.023),
        0.771 + j * 0.115,
        -0.495 - j * 0.061,
        0.132,
        0.558,
        0.129,
        -1.205 - j * 0.114,
        0,
        s * 0.153,
      )
  }
  m.mesh(body)
  return animalFeet(body, 0.184, 0.61, (b) => {
    b.rod(0xe18439, 0, 0.057, 0, 0, -0.539, 0, 0.063)
    for (const dx of [-0.133, 0, 0.133])
      b.rod(0xffb03d, 0, -0.55, -0.068, dx, -0.556, 0.277 - Math.abs(dx) * 0.55, 0.067, 5, true)
  })
}

function lilyHopper(body, hue, accent) {
  const m = new Batch(),
    belly = 0xffedb5
  m.put('i1', hue, 0, 0.446, -0.109, 0.566, 0.439, 0.541)
  m.put('i1', belly, 0, 0.403, 0.144, 0.473, 0.353, 0.473)
  m.put('i1', hue, 0, 0.655, 0.197, 0.603, 0.295, 0.485)
  for (const s of [-1, 1]) {
    m.put('i1', hue, s * 0.339, 0.86, 0.365, 0.262, 0.267, 0.261)
    m.put('i1', ink, s * 0.339, 0.885, 0.478, 0.215, 0.213, 0.194)
    m.put('i0', accent, s * 0.397, 0.63, 0.554, 0.115, 0.057, 0.069)
    m.rod(coal, 0, 0.568, 0.678, s * 0.136, 0.601, 0.666, 0.019, 5)
    m.put('i1', hue, s * 0.474, 0.33, -0.243, 0.23, 0.29, 0.36, -0.734)
  }
  eyes(body, 0.916, 0.666, 0.339, 0xffea81, 0.068)
  m.drum(9, 0x318e65, 0, 0.967, -0.119, 0.411, 0.052)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    m.put(
      'gem',
      i % 2 ? accent : mix(accent, 0xfff4e3, 0.29),
      0.145 * sin(a),
      1.095,
      0.145 * cos(a) - 0.12,
      0.151,
      0.24,
      0.09,
      0.726,
      a,
    )
  }
  m.put('i1', brass, 0, 1.132, -0.12, 0.117, 0.134, 0.117)
  m.mesh(body)
  return animalFeet(body, 0.398, 0.282, (b, s) => {
    b.put('i0', hue, 0, -0.161, 0.244, 0.114, 0.214, 0.158, -0.69, 0, s * 0.321)
    for (let i = -1; i <= 1; i++)
      b.put('i0', hue, s * 0.073 + i * 0.104, -0.213, 0.378, 0.082, 0.078, 0.157, 0, i * 0.469)
    b.put('i1', hue, s * 0.164, -0.174, -0.222, 0.129, 0.125, 0.357)
  })
}

function creatureModel(o, type, variant = 0) {
  const body = group(o),
    entry = species[type],
    [hue, accent] = entry.palette[variant]
  let feet = [],
    wings
  if (type <= 4) feet = forestCreature(body, type, hue, accent)
  else if (type === 5) feet = cloverHare(body, hue, accent)
  else if (type === 6) feet = mantleback(body, hue, accent)
  else if (type === 7) wings = steamMoth(body, hue, accent)
  else if (type === 8) feet = thresholdHeron(body, hue, accent)
  else if (type === 9) feet = lilyHopper(body, hue, accent)
  if (variant === 3) glow(body, 0, entry.height * 0.51, -0.38, 3.2, 0xffce34, 0.88)
  return { body, feet, wings }
}

function fruitModel(o, fruit, gold = false) {
  const m = new Batch(random(118 + fruit)),
    color = gold ? 0xffad0c : fruits[fruit].color,
    highlight = gold ? 0xffef8c : mix(color, 0xfff0cc, 0.26),
    leaf = gold ? 0xffed77 : 0x7ad03c,
    stem = gold ? 0xac641b : 0x387a42
  function sprig(y) {
    m.rod(stem, 0, y - 0.13, 0, 0.059, y + 0.158, -0.035, 0.032)
    m.put('gem', leaf, -0.132, y + 0.155, 0, 0.115, 0.199, 0.076, 0, 0, 1.231)
    m.put('gem', shade(leaf, 0.704), 0.151, y + 0.101, -0.014, 0.083, 0.17, 0.089, 0, 0, -0.967)
  }
  switch (fruit) {
    case 0: // Heart-shaped strawberry with a flared calyx and pale pips.
      m.put('i1', color, 0, 0.043, 0, 0.416, 0.337, 0.406, 0, 0, 0, 0.26)
      m.put('c9', color, 0, -0.216, 0, 0.372, 0.549, 0.366, Math.PI)
      for (let i = 0; i < 7; i++) {
        const a = (i * TAU) / 7
        m.put(
          'gem',
          i % 2 ? leaf : shade(leaf, 0.78),
          sin(a) * 0.205,
          0.288,
          cos(a) * 0.205,
          0.131,
          0.221,
          0.055,
          1.976,
          a,
        )
        for (const [r, y, d] of [
          [0.407, 0.079, 0],
          [0.318, -0.121, 0.48],
          [0.159, -0.277, 0],
        ])
          m.put('gem', 0xffed99, r * sin(a + d), y, r * cos(a + d), 0.036, 0.06, 0.038)
      }
      m.rod(stem, 0, 0.332, 0, 0.06, 0.478, -0.057, 0.046)
      break
    case 1:
      m.put('i1', color, 0, -0.156, 0, 0.371, 0.348, 0.364, 0, 0, 0, 0.3)
      m.put('i1', color, -0.02, 0.057, 0, 0.274, 0.328, 0.282, 0, 0, 0.19, 0.39)
      m.put('gem', highlight, -0.186, -0.05, 0.283, 0.055, 0.112, 0.054, -0.4)
      sprig(0.315)
      break
    case 2:
      for (let i = 0; i < 3; i++) {
        const count = [5, 3, 1][i],
          r = [0.244, 0.157, 0][i]
        for (let j = 0; j < count; j++) {
          const a = (j * TAU) / count + i * 1.3
          m.put(
            'i1',
            j % 3 ? color : mix(highlight, color, 0.66),
            r * sin(a),
            0.16 - i * 0.251,
            r * cos(a),
            0.182,
            0.191,
            0.18,
            0,
            0,
            0,
            0.255,
          )
        }
      }
      sprig(0.236)
      break
    case 3: {
      // Carambola, cut across the five ridges, tilted up toward the camera.
      const rim = Array.from({ length: 10 }, (_, i) => {
        const a = (i * TAU) / 10,
          r = i % 2 ? 0.24 : 0.528
        return [r * sin(a), r * cos(a), -0.44 * r * cos(a)]
      })
      rim.forEach((v, i) => {
        const w = rim[(i + 1) % rim.length]
        m.tri(i % 2 ? color : highlight, ...v, ...w, 0, 0.113, 0.292)
        m.tri(shade(color, i % 2 ? 0.78 : 1), ...w, ...v, 0, -0.124, -0.317)
      })
      m.put('gem', 0xfff3a5, 0, 0.104, 0.261, 0.112, 0.126, 0.111)
      break
    }
    case 4:
      m.put('i1', color, 0, -0.105, 0, 0.415, 0.371, 0.411, 0, 0, 0, 0.275)
      for (let i = 0; i < 6; i++) {
        const a = (TAU * i) / 6
        m.put(
          'gem',
          i % 2 ? leaf : shade(leaf, 0.714),
          sin(a) * 0.154,
          0.287,
          cos(a) * 0.154,
          0.14,
          0.241,
          0.115,
          0.58,
          a,
        )
        m.put('gem', highlight, 0.387 * sin(a), -0.044, 0.387 * cos(a), 0.071, 0.215, 0.038, -0.159, a)
      }
      m.put('i1', highlight, 0, 0.187, 0, 0.23, 0.145, 0.23)
      break
    case 5:
      for (const s of [-1, 1])
        m.put(
          'i1',
          s > 0 ? color : mix(color, highlight, 0.49),
          s * 0.135,
          -0.053,
          0,
          0.306,
          0.398,
          0.359,
          0,
          0,
          -s * 0.333,
          0.274,
        )
      m.put('i1', gold ? 0xfffbdc : 0xbcfaff, 0.208, 0.135, 0.295, 0.068, 0.079, 0.076)
      sprig(0.289)
      break
    case 6:
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8
        m.put(
          'i1',
          shade(color, i % 2 ? 1 : 0.81),
          sin(a) * 0.235,
          -0.052,
          cos(a) * 0.235,
          0.172,
          0.333,
          0.235,
          0,
          a,
          0,
          0.209,
        )
      }
      m.rod(stem, 0, 0.171, 0, -0.064, 0.422, 0, 0.081)
      m.rod(stem, -0.064, 0.399, 0, 0.103, 0.466, 0, 0.064)
      break
    case 7:
      for (const s of [-1, 1]) {
        const x = s * 0.198,
          y = -0.111 + s * 0.062
        m.put('i1', color, x, y, 0, 0.224, 0.298, 0.241, 0, 0, s * 0.267, 0.334)
        m.put('c7', highlight, s * 0.237, y - 0.104, 0, 0.235, 0.431, 0.238, 0, 0, s * 0.242)
        m.put('i0', brass, s * 0.249, y - 0.34, 0, 0.087, 0.085, 0.081)
        m.rod(stem, x * 0.766, y + 0.142, 0, 0, 0.364, 0, 0.03)
      }
      sprig(0.286)
      break
    case 8:
      m.put('i1', color, 0, 0, 0, 0.472, 0.368, 0.411, 0, 0, 0, 0.167)
      for (let i = -2; i <= 2; i++) {
        const f = Math.sqrt(1 - (i * 0.365) ** 2)
        m.put('i1', shade(color, 0.33), i * 0.173, 0, 0, 0.053, 0.386 * f, 0.425 * f)
      }
      m.rod(stem, 0.432, 0, 0, 0.526, 0.066, 0, 0.045)
      break
    case 9:
      for (let i = 0; i < 8; i++) {
        const a = (TAU * i) / 8
        m.put(
          'gem',
          i % 2 ? highlight : color,
          0.277 * sin(a),
          -0.004,
          0.277 * cos(a),
          0.184,
          i % 2 ? 0.37 : 0.462,
          0.133,
          i % 2 ? 0.663 : 0.363,
          a,
        )
        m.put('i0', 0xffdb55, 0.141 * sin(a), 0.168, 0.141 * cos(a), 0.074, 0.12, 0.074)
      }
      m.put('i1', color, 0, -0.086, 0, 0.302, 0.321, 0.309)
      break
  }
  m.mesh(o)
  glow(o, 0, 0, -0.12, gold ? 2.45 : 1.61, gold ? 0xffd340 : highlight, gold ? 0.91 : 0.39)
}

function chestModel(o) {
  const m = new Batch(),
    shine = new Batch()
  m.box(wood, 0, 0.425, 0, 1.45, 0.8, 0.93)
  m.put('d8', 0xba6242, 0, 0.78, 0, 0.498, 1.498, 0.52, 0, 0, Math.PI / 2)
  for (const s of [-1, 1]) {
    m.box(brass, s * 0.574, 0.452, 0, 0.127, 0.808, 0.97)
    m.put('d8', brass, s * 0.588, 0.788, 0, 0.529, 0.14, 0.55, 0, 0, Math.PI / 2)
  }
  m.box(brass, 0, 0.69, 0, 1.539, 0.121, 1.032)
  m.box(brass, 0, 0.182, 0, 1.513, 0.103, 0.971)
  m.box(0xffdb66, 0, 0.63, 0.526, 0.32, 0.37, 0.078)
  m.put('gem', coal, 0, 0.67, 0.571, 0.056, 0.117, 0.04)
  shine.box(0xfff497, 0, 0.747, 0, 1.493, 0.061, 1.049)
  m.mesh(o)
  shine.mesh(o, unlit, false)
  glow(o, 0, 1.05, 0.48, 2.45, 0xffb82d, 0.69)
  shadow(o, 0, 0, 2.69, 1.84)
  o.rotation.y = 0.56
}
