'use strict'
const field = document.querySelector('#field'),
  overlay = document.querySelector('#fx'),
  ctx = overlay.getContext('2d')
const pitch = 0.69,
  sy = sin(pitch),
  cy = cos(pitch)
const gl = new T.WebGLRenderer({
  canvas: field,
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
})
gl.shadowMap.enabled = true
gl.shadowMap.type = T.PCFShadowMap
gl.shadowMap.autoUpdate = false
gl.setClearColor(0x5ecbd6)
const camera = new T.OrthographicCamera(-12, 12, 8, -8, 0.1, 95)
camera.rotation.x = -pitch
const scene = new T.Scene(),
  sky = new T.HemisphereLight(0xfffaff, 0xd7c3ff, 2.19),
  sun = new T.DirectionalLight(0xffedcc, 2.12)
sun.castShadow = true
const handheld = matchMedia('(pointer:coarse)').matches
sun.shadow.mapSize.setScalar(handheld ? 1024 : 2048)
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 })
sun.shadow.bias = -0.00032
sun.shadow.normalBias = 0.027
sun.shadow.radius = 2
scene.add(sky, sun, sun.target)
const worldCenter = point(0, 0),
  cam = point(0, 0)
let width,
  height,
  scale,
  dpr,
  level,
  player,
  fairy,
  feetRing,
  camY = 0
let sparks = [],
  texts = [],
  fade = [],
  landingArea,
  miniBase
// A pinch changes the camera only. Reallocating both GPU buffers for every
// pointer movement causes dropped frames on phones.
function projectWorld(zoom) {
  state.zoom = clamp(Number.isFinite(zoom) ? zoom : 1, 0.78, 1.28)
  const portrait = height > width
  scale = portrait
    ? Math.max(width / 15, Math.min(height / 21.2, width / 13.35))
    : Math.max(height / 16.3, Math.min(width / 23.6, height / 12.88))
  scale = Math.max(width / 41, height / 41, Math.min(scale, width / 15 + 8) * state.zoom)
  const w = width / scale / 2,
    h = height / scale / 2
  Object.assign(camera, { left: -w, right: w, top: h, bottom: -h })
  camera.updateProjectionMatrix()
}
function resize() {
  width = innerWidth
  height = innerHeight
  projectWorld(state.zoom)
  dpr = Math.min(devicePixelRatio, 2, Math.sqrt((handheld ? 1450000 : 2950000) / (width * height)))
  gl.setPixelRatio(dpr)
  gl.setSize(width, height, false)
  overlay.width = width * dpr
  overlay.height = height * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}
resize()
window.addEventListener('resize', resize)
function screen(p, y = 0) {
  return {
    x: width * 0.5 + (p.x - cam.x) * scale,
    y: height * 0.5 + ((p.z - cam.z) * sy - (y - camY) * cy) * scale,
  }
}
function ground(x, y) {
  const X = cam.x + (x - width * 0.5) / scale,
    base = cam.z + (y - height * 0.5) / scale / sy
  // March back along the viewing ray from above the highest ridge.
  let lo = base - 11,
    hi = base + 13
  for (let i = 0; i < 13; i++) {
    const z = (lo + hi) / 2
    if (z - base < ((groundY(point(X, z)) - camY) * cy) / sy) lo = z
    else hi = z
  }
  return point(X, hi)
}
function centerCamera() {
  Object.assign(cam, point(hero.x, hero.z - 0.56))
  camY = groundY(hero)
  worldCenter.x = Infinity
}
function position(o, p, y = 0) {
  o.position.set(p.x, y, p.z)
}
// Cache scenery shadows only. Moving characters have their own contact shadows.
function dynamic(root) {
  root.traverse((o) => {
    o.castShadow = false
  })
}
function populate() {
  if (level) dispose(level)
  chunks.clear()
  sparks = []
  texts = []
  fade = []
  miniBase = null
  nearby = []
  solids = []
  level = group(scene)
  const root = group(level)
  player = { root, ...heroModel(root) }
  player.worn = wardrobe()
  dynamic(root)
  landingArea = group(level)
  terrain(landingArea, island)
  decorate(landingArea, island, fade)
  bridge(landingArea, { a: island, b: island.edges[0] })
  fairy = group(level)
  const m = new Batch()
  m.put('i1', 0xfff69d, 0, 0, 0, 0.146, 0.164, 0.146)
  for (const s of [-1, 1]) m.put('gem', 0xc3fffc, s * 0.183, 0.095, 0, 0.067, 0.175, 0.079, 0, 0, s * -1.09)
  m.mesh(fairy, unlit, false)
  glow(fairy, 0, 0, 0, 1.45, 0xffe164)
  const feet = group(level)
  shadow(feet, 0, 0, 2.36, 1.71, 0.002)
  circle(feet, 0.836, 0.032, 0xffffcf, 0.9)
  const diamonds = new Batch()
  for (let i = 0; i < 4; i++)
    diamonds.put('gem', 0xfff6be, cos(i * 1.57) * 0.84, 0, sin(i * 1.57) * 0.84, 0.069, 0.056, 0.069)
  diamonds.mesh(feet, unlit, false)
  feetRing = feet
  centerCamera()
  stream()
}
function flash(p, c, amount = 14, speed = 3, y = 1) {
  for (let i = 0; i < amount; i++) {
    const a = Math.random() * TAU,
      d = Math.random() * speed
    sparks.push({
      ...point(p.x, p.z),
      y: y + groundY(p),
      vx: cos(a) * d,
      vz: sin(a) * d,
      vy: 1 + Math.random() * 4,
      c,
      t: 0.26 + Math.random() * 0.4,
      size: Math.random() * 0.078 + 0.035,
    })
  }
}
function label(p, txt, c = '#fff6d8', big = false, y = 1.8) {
  texts.push({ ...point(p.x, p.z), txt, c, big, y: y + groundY(p), t: 1 })
}
function star(x, y, r, c) {
  ctx.fillStyle = c
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.lineTo(x + r * 0.26, y - r * 0.21)
  ctx.lineTo(x + r * 0.76, y)
  ctx.lineTo(x + r * 0.24, y + r * 0.24)
  ctx.lineTo(x, y + r)
  ctx.lineTo(x - r * 0.25, y + r * 0.23)
  ctx.lineTo(x - r * 0.76, y)
  ctx.lineTo(x - r * 0.22, y - r * 0.25)
  ctx.fill()
}

function spawnProp(c, p, rand) {
  const b = biomes[p.bio]
  const y = groundY(p)
  if (['lamp', 'crystal', 'pillar'].includes(p.kind)) {
    const holder = group(c.root, p.x, y, p.z)
    decorate(holder, { ...p, props: [p], seed: c.seed++ }, c.fade)
    return
  }
  const o = group(c.root, p.x, y, p.z)
  if (p.kind === 'arch') arch(o, b, rand, false)
  else if (['pine', 'cherry'].includes(p.kind)) tree(o, b, p.kind, rand)
  else groveModel(o, b, p.kind, rand)
  o.scale.setScalar(p.size)
  if (o.userData.animate) c.animated.push(o)
  const size =
    { arch: 2.4, pine: 1.55, cherry: 2.96, icepine: 1.75, spire: 1.26, fungus: 1.25, nest: 1 }[p.kind] || 2.58
  if (p.kind !== 'arch') {
    o.rotation.y = rand() * TAU
    shadow(o, 0, 0, size * 1.95)
  }
  c.fade.push({ o, p, size: size * p.size, height: (size < 1.5 ? 3.65 : 5.84) * p.size })
}
function makeAnimal(root, p) {
  const model = creatureModel(root, p.type, p.v)
  dynamic(root)
  return { ...model, root, shade: shadow(root, 0, 0, 2.1, 1.85, 0.012) }
}
function spawnItem(c, p) {
  const o = group(c.root, p.x, p.y + 0.065, p.z)
  p.root = o
  if (p.kind === 'gear') chestModel(o)
  else if (p.kind === 'animal') {
    p.actor = makeAnimal(o, p)
    o.rotation.y = p.x > hero.x ? -0.55 : 0.53
  } else {
    shadow(o, 0, 0, 1.7)
    const leaves = new Batch()
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU
      leaves.put(
        'gem',
        i % 2 ? 0x30915a : 0x83ce56,
        0.33 * sin(a),
        0.16,
        0.33 * cos(a),
        0.188,
        0.31,
        0.116,
        1.18,
        a,
      )
    }
    leaves.mesh(o)
    p.fruit = group(o, 0, 0.68, 0)
    fruitModel(p.fruit, p.type, p.gold)
    glow(o, 0, 0.69, 0, 1.85, p.gold ? 0xffd340 : 0xfff1a4, 0.41)
  }
  dynamic(o)
}
function loadArea(i, j) {
  const c = generate(i, j)
  Object.assign(c, { root: group(level), seed: chunkSeed(i, j, 99), animated: [], fade: [] })
  const rand = random(c.seed)
  renderLand(c.root, i, j)
  for (const p of c.props) spawnProp(c, p, rand)
  for (const p of c.items) spawnItem(c, p)
  return c
}
function stream() {
  const hw = Math.ceil(width / scale / 2) + 6,
    hh = Math.ceil(height / scale / 2 / sy) + 8
  const i0 = Math.floor((cam.x - hw) / SIDE),
    i1 = Math.floor((cam.x + hw) / SIDE)
  const j0 = Math.floor((cam.z - hh - (camY > 1 ? 6 : 0)) / SIDE),
    j1 = Math.floor((cam.z + hh + 7) / SIDE)
  let changed = false
  for (const [id, c] of chunks) {
    if (c.i < i0 || c.i > i1 || c.j < j0 || c.j > j1) {
      dispose(c.root)
      chunks.delete(id)
      changed = true
    }
  }
  for (let i = i0; i <= i1; i++)
    for (let j = j0; j <= j1; j++) {
      const id = keyOf(i, j)
      if (!chunks.has(id)) {
        chunks.set(id, loadArea(i, j))
        changed = true
      }
    }
  if (changed) {
    nearby = []
    solids = []
    for (const p of island.props) obstacle(p, solids)
    for (const c of chunks.values()) {
      nearby.push(...c.items)
      for (const p of c.props) obstacle(p, solids)
    }
  }
  if (changed || dist(worldCenter, cam) > 6) {
    Object.assign(worldCenter, cam)
    sun.position.set(cam.x - 17, 29 + camY, cam.z - 9)
    position(sun.target, cam, camY)
    gl.shadowMap.needsUpdate = true
  }
}
function addFriend(key, p) {
  const f = { ...wild(point(p.x, p.z), key >> 2, key % 4), face: 1.3 }
  f.actor = makeAnimal(group(level), f)
  f.actor.root.scale.setScalar(0.81)
  followers.push(f)
}
function walkAnimal(a, face, moving, phase, t) {
  a.root.rotation.y = Math.PI / 2 - face
  const hop = sin(t * (moving ? 13 : 3) + phase),
    stretch = hop * 0.045
  a.body.scale.set(1 - stretch * 0.4, 1 + stretch, 1 - stretch * 0.4)
  a.body.position.y = moving ? Math.abs(hop) * 0.209 : 0
  a.feet.forEach((f, i) => (f.rotation.x = moving ? (i ? 1 : -1) * hop * 0.67 : 0))
  a.wings?.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.32 + 0.41 * sin(t * 11 + phase))))
}
function goldGlimmer(p, y, t) {
  for (let i = 0; i < 3; i++) {
    const a = 2.094 * i + p.x + t * 1.86
    const q = screen(p, y + 0.43 * cos(a * 1.5))
    const r = (0.62 + 0.36 * sin(a * 2.5)) * Math.min(11, scale * 0.21)
    star(q.x + cos(a) * scale * 0.72, q.y, r, '#ffd13c')
    star(q.x + cos(a) * scale * 0.72, q.y, r * 0.61, '#fffada')
  }
}
function drawFriends(dt, t) {
  // Follow the bends in the walked path in staggered rows. When first
  // loading or arriving at an arch, fan out until a new trail has formed.
  const rowSize = followers.length < 5 ? 2 : followers.length < 16 ? 3 : 5
  for (let i = 0; i < followers.length; i++) {
    const f = followers[i],
      row = Math.floor(i / rowSize),
      slot = i % rowSize
    const mark = (row + 1) * 6
    const center = trail[Math.min(mark, trail.length - 1)]
    const a = angle(trail[Math.max(0, Math.min(mark, trail.length - 1) - 4)], center)
    const side = slot - Math.min(rowSize - 1, followers.length - row * rowSize - 1) / 2
    let pos = offset(center, a + 1.57, side * 1.3)
    if (mark >= trail.length) pos = offset(hero, i * 2.4 + 0.24, 1.92 + Math.sqrt(i) * 1.12)
    if (!clear(pos) || dist(pos, hero) < 1.22) {
      // Tight bends, bridge landings and arch pillars may block an outer
      // lane. Fan around the obstruction instead of piling onto the hero.
      const fan = angle(hero, pos)
      let fallback
      for (let j = 1; j <= 9; j++) {
        const q = offset(
          hero,
          fan + (j % 2 ? 1 : -1) * 0.43 * Math.ceil(j / 2),
          Math.max(1.7, dist(hero, pos) - 0.15 * j),
        )
        if (clear(q) && dist(q, hero) > 1.29) {
          fallback = q
          break
        }
      }
      pos = fallback || center
    }
    const d = dist(f, pos),
      moving = d > 0.18
    if (moving) {
      f.face = angle(f, pos)
      Object.assign(f, toward(f, pos, Math.min(1, dt * Math.max(3.9, speed() / d))))
    } else if (!hero.moving) f.face = 1.36 + 0.45 * sin(t * 0.68 + i)
    const y = groundY(f)
    position(f.actor.root, f, y + 0.075)
    walkAnimal(f.actor, f.face, moving, f.phase, t)
    if (f.v === 3) goldGlimmer(f, y + 0.94, t)
  }
}
function veil(list, focus) {
  for (const item of list) {
    const { o, p, size, height: h } = item
    const hide = focus.some((q) => {
      const dz = p.z - q.z
      return dz > 0.05 && dz < (h * cy) / sy + 1.3 && Math.abs(q.x - p.x) < size + 0.43
    })
    if (item.veiled === hide) continue
    item.veiled = hide
    o.traverse((child) => {
      if (child.material === matte || child.material === veiled) child.material = hide ? veiled : matte
      else if (child.material !== shadeMat && (child.isMesh || child.isSprite)) child.visible = !hide
    })
  }
}
function draw(dt, t) {
  const lag = 1 - Math.exp(-dt * 9)
  cam.x += (hero.x - cam.x) * lag
  cam.z += (hero.z - 0.56 - cam.z) * lag
  const y = groundY(hero)
  camY += (y - camY) * lag
  stream()
  camera.position.set(cam.x, camY + 40 * sy, cam.z + 40 * cy)
  ctx.clearRect(0, 0, width, height)
  const focus = [hero, ...nearby.filter((p) => dist(p, hero) < 6.2 && available(p))]
  veil(fade, focus)
  for (const c of chunks.values()) {
    veil(c.fade, focus)
    for (const o of c.animated) o.userData.animate(t)
  }
  const { root, body, scarf, feet } = player
  for (const part of player.worn) part.o.visible = has(part.key)
  position(root, hero, y + 0.094)
  position(feetRing, hero, y + 0.097)
  root.rotation.y = Math.PI / 2 - hero.face
  const run = hero.moving ? sin(t * 16) : 0
  body.position.y = Math.abs(run) * 0.136 + sin(t * 3) * 0.035
  body.rotation.x = Math.abs(run) * 0.085
  feet[0].rotation.x = run * 0.85
  feet[1].rotation.x = -run * 0.85
  scarf.rotation.x = sin(t * 6) * 0.118 + (hero.moving ? 0.21 : 0)
  scarf.rotation.y = 0.72 + 0.27 * sin(t * 4)
  fairy.position.set(
    hero.x - 0.95 + sin(t * 1.8) * 0.29,
    y + 1.66 + 0.23 * sin(t * 3),
    hero.z - 0.66 + cos(t * 1.5) * 0.37,
  )
  for (const p of nearby) {
    // Another individual with a familiar coat can still live in its habitat.
    // Only the one that actually joined leaves its birthplace.
    const relative =
      p.kind === 'animal' && befriended(p.key) && state.seen[p.key] && dist(p, state.seen[p.key]) > 0.01
    p.root.visible = (available(p) || relative) && dist(cam, p) < 31
    if (!p.root.visible) continue
    if (p.kind === 'animal') {
      const face =
        dist(hero, p) < 3
          ? angle(p, hero)
          : 1.57 + (p.x > hero.x ? 0.55 : -0.55) + 0.23 * sin(p.phase + t * 0.85)
      walkAnimal(p.actor, face, false, p.phase, t)
      if (p.v === 3) goldGlimmer(p, p.y + 1.25, t)
      if (relative && dist(hero, p) < 3.8) {
        const q = screen(p, p.y + species[p.type].height + 0.45 + 0.07 * sin(3 * t))
        ctx.textAlign = 'center'
        ctx.font = 'bold 19px Nunito, sans-serif'
        ctx.strokeStyle = '#764039'
        ctx.fillStyle = '#ffb3b0'
        ctx.lineWidth = 3
        ctx.strokeText('♥', q.x, q.y)
        ctx.fillText('♥', q.x, q.y)
      }
    } else {
      const fruit = p.kind === 'fruit'
      if (fruit) {
        p.fruit.rotation.y = 0.55 * sin(t * 1.1 + p.x)
        p.fruit.position.y = 0.69 + 0.084 * sin(t * 2.35 + p.z)
        if (p.gold) goldGlimmer(p, p.y + 0.98, t)
      }
      const q = screen(p, p.y + (fruit ? 1.57 : 1.88) + 0.12 * sin(t * 3 + p.x))
      star(q.x, q.y, fruit ? 6.5 : 10, '#ffe056')
      star(q.x, q.y, fruit ? 4 : 6, '#fff')
    }
  }
  drawFriends(dt, t)
  gl.render(scene, camera)
  if (hero.route.length) {
    const q = hero.route.at(-1),
      p = screen(q, groundY(q) + 0.12)
    ctx.strokeStyle = '#fff9d6'
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.ellipse(p.x, p.y, 16 + sin(t * 9) * 3, 9, 0, 0, TAU)
    ctx.stroke()
  }
  waterWake(t)
  particles(dt, t)
}

// Small worn versions of travel finds preserve the wanderer's hood and silhouette.
function wardrobe() {
  const worn = []
  function part(key, parent, build) {
    const o = group(parent),
      m = new Batch()
    build(m)
    m.mesh(o)
    worn.push({ o, key })
  }
  part(0, player.body, (m) => {
    for (const s of [-1, 1]) {
      m.put('gem', 0xc7ff96, s * 0.15, 0.981, 0.547, 0.067, 0.182, 0.052, 0, 0, -s * 1.07)
      m.put('gem', 0x63d788, s * 0.12, 0.922, 0.545, 0.055, 0.128, 0.045, 0, 0, -s * 1.31)
    }
  })
  for (const foot of player.feet)
    part(1, foot, (m) => {
      m.box(0x754533, 0, -0.183, 0.04, 0.288, 0.256, 0.396)
      m.put('d8', 0xffe6bc, 0, -0.056, 0.016, 0.205, 0.117, 0.208)
      m.box(0x395972, 0, -0.299, 0.054, 0.299, 0.061, 0.41)
      m.box(0xf8bb5c, 0, -0.157, 0.19, 0.228, 0.044, 0.108)
    })
  part(2, player.body, (m) => {
    for (const s of [-1, 1]) {
      m.put('i0', 0x2d8464, s * 0.336, 0.868, -0.106, 0.296, 0.18, 0.36)
      m.put('gem', 0x4abc75, s * 0.44, 0.955, 0.118, 0.145, 0.213, 0.086, 0.2, 0, -s * 0.97)
      m.put('gem', 0xfcca4f, s * 0.38, 0.901, 0.212, 0.048, 0.12, 0.038, 0.12, 0, -s * 0.79)
      m.put('gem', 0x238062, s * 0.364, 0.65, -0.43, 0.231, 0.494, 0.125, 0.36, 0, s * 0.26)
      m.put('gem', 0x87ce53, s * 0.42, 0.605, -0.55, 0.085, 0.38, 0.077, 0.36, 0, s * 0.25)
    }
  })
  part(3, player.body, (m) => {
    m.put('i1', 0x60deff, 0, 0.958, 0.587, 0.095, 0.1, 0.082)
    m.put('i0', 0xf1fffe, -0.018, 0.98, 0.656, 0.039, 0.037, 0.036)
  })
  part(4, player.body, (m) => {
    m.put('d7', 0xfeba41, -0.35, 0.52, 0.33, 0.13, 0.115, 0.132)
    m.put('i1', 0xf9af3e, -0.35, 0.605, 0.33, 0.11, 0.14, 0.118)
    m.put('i0', 0xe5883d, -0.35, 0.439, 0.33, 0.053, 0.064, 0.057)
  })
  part(5, player.body, (m) => {
    m.rod(0xffcb37, 0.39, 1.81, -0.24, 0.96, 2.52, -0.4, 0.032)
    for (let i = 0; i < 5; i++) {
      m.put(
        'gem',
        i < 3 ? 0xff7f32 : 0xffdd52,
        0.58 + i * 0.088,
        2 + i * 0.113,
        -0.27 - i * 0.035,
        0.12,
        0.243,
        0.058,
        0,
        0,
        -0.83,
      )
    }
  })
  return worn
}
