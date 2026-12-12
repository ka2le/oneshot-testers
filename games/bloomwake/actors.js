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
function blade(o, w) {
  const m = new Batch(),
    rare = w.rare,
    c = rare ? 0x71ffff : 0xedffff,
    d = rare ? 0x389bc9 : 0x9eb7d2
  m.rod(ink, 0, -0.28, 0, 0, 0.37, 0, 0.056)
  m.put('gem', brass, 0, -0.27, 0, 0.097, 0.132, 0.097)
  m.box(brass, 0, 0.25, 0, 0.56, 0.091, 0.14)
  for (const s of [-1, 1]) {
    m.put('gem', brass, s * 0.27, 0.29, 0, 0.067, 0.145, 0.081, 0, 0, -s * 0.55)
    m.tri(s > 0 ? c : d, 0, 0.27, 0.11, 0.14 * s, 0.31, 0, s * 0.18, 1.27, 0)
    m.tri(s > 0 ? c : d, 0, 0.27, 0.11, 0, 1.3, 0.089, s * 0.18, 1.27, 0)
    m.tri(c, 0, 1.3, 0.089, s * 0.18, 1.27, 0, 0, 1.85, 0)
    m.tri(d, 0, 0.27, -0.11, 0, 1.65, 0, s * 0.18, 1.27, 0)
    m.tri(c, 0, 0.27, -0.11, 0.14 * s, 0.31, 0, s * 0.18, 1.27, 0)
  }
  m.put('gem', brass, 0, 0.297, 0.09, 0.16, 0.22, 0.07)
  m.put('gem', rare ? 0xcc75ff : 0x42c8d6, 0, 0.31, 0.14, 0.088, 0.134, 0.06)
  if (w.kind === 1)
    for (const s of [-1, 1]) m.put('gem', c, s * 0.19, 1.09, 0, 0.18, 0.37, 0.09, 0, 0, -s * 0.55)
  if (w.kind === 2) m.box(brass, 0, 0.84, 0, 0.036, 0.75, 0.19)
  m.mesh(o)
  if (rare) glow(o, 0, 1.05, 0, 1.33, 0x68ffff, 0.63)
}
function heroModel(o, w) {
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
  m.mesh(body)
  const scarf = group(body, -0.28, 1.026, -0.156),
    fabric = new Batch()
  fabric.box(hood, 0, 0.045, -0.43, 0.26, 0.079, 0.88, 0.13)
  fabric.box(0xd3362d, 0, 0.005, -1.13, 0.263, 0.077, 0.66, -0.3)
  fabric.box(silk, 0, -0.039, -1.292, 0.275, 0.089, 0.083, -0.3)
  fabric.mesh(scarf)
  const sword = group(body, 0.45, 0.65, 0.27)
  blade(sword, w)
  sword.scale.set(1.37, 1.13, 1.2)
  return { body, feet, scarf, sword }
}
function enemyModel(o, type) {
  const body = group(o),
    m = new Batch(random(27 + type)),
    boss = type === 4,
    fox = type === 3
  const hue = [0x955bba, 0x374269, 0x6da5cf, 0xcd6145, 0x455b67][type]
  const petal = [0xff86bf, 0xff634e, 0x9df6ff, 0xffd26e, 0xff9ec2][type]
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
  if (boss) o.scale.setScalar(1.86)
  return { body, feet }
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
