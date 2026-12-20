'use strict'
const $ = (s) => document.querySelector(s)
const field = $('#field'),
  vista = $('#vista'),
  overlay = $('#fx'),
  ctx = overlay.getContext('2d')
const gl = new T.WebGLRenderer({
  canvas: field,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
})
const pitch = 0.227,
  sy = sin(pitch),
  cy = cos(pitch)
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-12, 12, 7, -7, 0.1, 84)
camera.rotation.x = -pitch
const sun = new T.DirectionalLight(0xffedcc, 2.12)
sun.position.set(-5.4, 9.5, 5.2)
const skyLight = new T.HemisphereLight(0xfffaff, 0xd7c3ff, 2.19)
scene.add(skyLight, sun)
const actors = group(scene),
  player = { root: actors, ...heroModel(actors) }
const contact = shadow(scene, 0, 0, 1.86, 1.12)
const baskets = new Map()
const wings = new Batch()
for (const s of [-1, 1]) {
  for (let j = 0; j < 3; j++)
    wings.put(
      'gem',
      j ? 0x7affed : 0xfff4a1,
      s * (0.32 + j * 0.22),
      j * 0.11,
      0,
      0.129,
      0.52,
      0.116,
      0,
      0,
      -s * 1.03,
    )
}
const plume = wings.mesh(scene, unlit)
const cam = { x: 0, y: 0, focus: 0, look: 1, zone: 0 }
let width,
  height,
  dpr,
  scale,
  stride = 0,
  particles = []
const nearby = new Map()
let scenery = createVista(vista, state.seed)
let drawCanopy = createCanopy(state.seed)
function resize() {
  width = Math.max(1, innerWidth)
  height = Math.max(1, innerHeight)
  scale = Math.min(width / 14.55, Math.max(height / 15.1, Math.min(height / 11.7, width / 24.7)))
  dpr = Math.min(devicePixelRatio, 2, Math.sqrt(2220000 / (width * height)))
  const w = width / scale,
    h = height / scale
  Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
  camera.updateProjectionMatrix()
  gl.setPixelRatio(dpr)
  gl.setSize(width, height, false)
  const skyPixel = Math.min(dpr, 1.35)
  vista.width = width * skyPixel
  vista.height = height * skyPixel
  overlay.width = width * dpr
  overlay.height = height * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}
const lead = () => Math.min(4.05, (width / scale) * (width < height ? 0.235 : 0.151))
const lift = () => Math.min(3.3, (height / scale) * 0.163)
function groundFocus(f) {
  // Keep the landing beyond an open shaft in view. Leave the starting
  // courtyard clear, then centre the view between storeys underground.
  if (f.below) return f.y - (f.deck || f.thin ? lift() * 0.8 : 0)
  if (f.thin && (collected(f.area) || world.harvest[f.area]?.down)) return f.y - lift()
  if (f.deck && f.area) return f.y - lift() * 0.52
  return f.y
}
function resetCamera() {
  cam.look = hero.face
  cam.x = hero.x + lead() * cam.look
  cam.focus = hero.floor ? groundFocus(hero.floor) : hero.y
  cam.y = cam.focus + lift()
  cam.zone = area
  cam.turnX = hero.x
  cam.direction = hero.face
}
function follow(dt) {
  const damp = (rate) => 1 - Math.exp(-dt * rate)
  // Changing direction for a tiny air correction should not whip the camera.
  if (cam.direction !== hero.face) {
    cam.direction = hero.face
    cam.turnX = hero.x
  }
  const turn = smooth(Math.abs(hero.x - cam.turnX) / 2.1)
  cam.look += (cam.direction - cam.look) * damp(3.85 * turn)
  const look = lead() * (hero.floor?.below || hero.floor?.thin ? 0.58 : 1)
  cam.x += (hero.x + look * cam.look - cam.x) * damp(12)
  const bound = (width / scale) * 0.245
  cam.x = clamp(cam.x, hero.x - bound, hero.x + bound)
  if (hero.floor) cam.focus = groundFocus(hero.floor)
  else {
    const fall = smooth((-hero.vy - 7) / 13)
    cam.focus = clamp(cam.focus, hero.y - 3.32, hero.y + 0.47 - fall * 1.65)
  }
  const falling = smooth((-hero.vy - 10) / 10)
  cam.y += (cam.focus + lift() - falling * 2.25 - cam.y) * damp(8.6 + falling * 3)
  cam.y = clamp(cam.y, hero.y - 0.97, hero.y + (height / scale) * 0.26)
  cam.zone += (area - cam.zone) * damp(1.9)
}
function project(x, y, z = 0) {
  return { x: width / 2 + (x - cam.x) * scale, y: height / 2 + ((cam.y - y) * cy + z * sy) * scale }
}
function buildObject(obj, root) {
  if (obj.id !== undefined) {
    garden(obj, root)
    if (obj === world.home) {
      const portal = glow(root, archX(0) - obj.x, 1.95, -1.13, 1, 0x7dffdf, 0.85)
      portal.scale.set(4.4, 6.7, 1)
      return (t) => {
        portal.visible = openKeep() && !befriended(5)
        portal.material.opacity = 0.81 + sin(t * 3) * 0.19
      }
    }
    return
  }
  const rand = random(world.seed + Math.floor(obj.x * 91))
  if (obj.lava !== undefined) {
    if (obj.roof !== undefined) {
      const masonry = new Batch(rand),
        light = new Batch(rand)
      vault(masonry, light, root, obj, rand)
      masonry.mesh(root)
      light.mesh(root, unlit)
    }
    return makePool(obj, root, rand)
  }
  if (obj.kind) return makeTrap(obj, root, rand)
  if (obj.arch !== undefined) {
    const { body, feet, wings } = creatureModel(root, obj.type, obj.coat)
    const s = obj.type === 0 ? 1.12 : 1
    shadow(root, 0, 0, 2.2, 1.15, 0.039)
    root.scale.setScalar(s)
    return (t) => {
      const happy = befriended(obj.area)
      root.rotation.y = clamp((hero.x - obj.x) * 0.207, -0.81, 0.81)
      body.position.y = happy ? Math.abs(sin(t * 5)) * (t - obj.fedAt < 1.9 ? 0.62 : 0.14) : 0.03
      body.scale.y = 1 + sin(t * 3.9) * 0.046
      feet.forEach((f, i) => {
        f.rotation.x = happy ? (i ? 1 : -1) * sin(t * 6) * 0.39 : 0
      })
      wings?.forEach((w, i) => {
        w.rotation.z = (i ? 1 : -1) * (0.32 + 0.41 * sin(t * 11))
      })
    }
  }
  const fruit = group(root)
  fruitModel(fruit, obj.type)
  fruit.scale.setScalar(1.18)
  glow(root, 0, 0.1, -0.25, 3.38, 0xffeb59, 0.7)
  const ground = shadow(root, 0, 0, 1.61, 0.98, -1.02)
  return (t) => {
    root.visible = !collected(obj.area)
    fruit.rotation.y = 0.53 * sin(t * 1.5)
    fruit.position.y = 0.11 * sin(t * 2.71)
    ground.scale.x = 1.52 - fruit.position.y * 1.9
  }
}
// Only build the kingdom within a few jumps of the camera. Keep a little
// extra behind the camera so reversing doesn't rebuild the same ledge.
function stream(t) {
  const span = width / scale / 2
  for (const [obj, node] of nearby) {
    if ((obj.area === 5) !== onRoof() || Math.abs(obj.x - cam.x) > span + 21 + (obj.w || 0) / 2) {
      dispose(node.root)
      nearby.delete(obj)
    }
  }
  for (const list of [level.floors, level.traps, level.pools, level.dens, level.harvest]) {
    for (const obj of list) {
      if (nearby.has(obj) || Math.abs(obj.x - cam.x) > span + 8 + (obj.w || 0) / 2) continue
      const root = group(scene, obj.x, obj.y, 0)
      nearby.set(obj, { root, tick: buildObject(obj, root) })
    }
  }
  for (const [obj, node] of nearby) {
    node.root.visible = Math.abs(obj.x - cam.x) < span + 5.2 + (obj.w || 0) / 2
    if (node.root.visible) node.tick?.(t)
  }
}
function showPlayer(dt, t) {
  const p = hero,
    speed = Math.abs(p.vx) / runSpeed
  const climb = !!p.mantle,
    run = p.floor && speed > 0.05,
    airborne = !p.floor
  const squish = sin((Math.PI * p.squash) / 0.115) * (p.impact || 0.77)
  const tuck = airborne ? smooth(1 - Math.abs(p.vy - 2) / 18) : 0
  stride += dt * speed * 19
  const step = sin(stride),
    breath = sin(t * 3.4)
  actors.visible = !lost
  // Offset along the viewing ray so the traveller remains visible when
  // passing through the thickness of a bridge or in front of a trunk.
  actors.position.set(p.x, p.y + 0.014 + (3.1 * sy) / cy, 3.1)
  actors.rotation.y +=
    (p.face * (run || airborne ? 0.99 : 0.57) - actors.rotation.y) * (1 - Math.exp(-dt * 29))
  actors.scale.setScalar(0.82)
  const body = player.body
  body.position.y = run ? Math.abs(step) * 0.107 : 0
  body.rotation.x = climb
    ? 0.38
    : run
      ? 0.15
      : airborne
        ? clamp(0.05 - p.vy * 0.013, -0.11, 0.2)
        : 0.024 * breath
  body.scale.y = 1 - squish * 0.14 + (airborne ? Math.abs(p.vy) * 0.004 - tuck * 0.042 : breath * 0.013)
  body.scale.x = 1 + squish * 0.112 + tuck * 0.034
  player.feet.forEach((f, i) => {
    f.rotation.x = (i ? 1 : -1) * (airborne ? 0.28 + tuck * 0.64 : run ? step * 0.95 : 0)
    f.position.y = 0.36 + (i ? 0.055 : 0.21) * tuck
  })
  const flutter = speed * 0.44 - 0.23 + sin(t * (run ? 16 : 4)) * 0.13 - p.vy * 0.047
  player.scarf.rotation.x += (flutter - player.scarf.rotation.x) * (1 - Math.exp(-dt * 17))
  player.scarf.rotation.y = sin(t * 7) * 0.11
  let ground
  for (const f of level.floors)
    if (f.l < p.x && f.r > p.x && f.y <= p.y + 0.02 && (!ground || ground.y < f.y)) ground = f
  contact.visible = !!ground && !lost && p.y - ground.y < 6
  if (contact.visible) {
    contact.position.set(p.x, ground.y + 0.039, 0)
    contact.scale.x = 1.71 - (p.y - ground.y) * 0.14
  }
  plume.visible = airborne && hasWings() && !p.extra && !lost
  plume.position.set(p.x, p.y + 0.27 + (2.2 * sy) / cy, 2.2)
  plume.scale.y = 1.2 + 0.44 * sin(t * 16)
  // Carry the actual fruit on a living thread. Its sway lags behind the
  // traveller on a reversal without delaying the controller or the pickup.
  for (const [i, bundle] of baskets) bundle.visible = !lost && collected(i) && !befriended(i)
  let slot = 0
  for (const i of state.picked) {
    if (befriended(i)) continue
    let bundle = baskets.get(i)
    if (!bundle) {
      bundle = group(scene)
      fruitModel(bundle, regions[i].type)
      bundle.scale.setScalar(0.74)
      baskets.set(i, bundle)
    }
    const goal = p.x - p.face * (1.35 + slot * 0.78)
    const j = bundle.position
    const speed = 1 - Math.exp(-dt * 13)
    if (Math.abs(j.x - goal) > 5 || Math.abs(j.y - p.y) > 6) j.set(goal, p.y + 1, 0)
    j.x += (goal - j.x) * speed
    j.y += (p.y + 1.29 + 0.18 * sin(t * 5 + slot) - j.y) * speed
    j.z = -0.44
    bundle.rotation.y = 0.41 * sin(t * 2.4)
    slot++
  }
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU,
      r = 1 + Math.random() * 4
    particles.push({
      x,
      y,
      color,
      age: 0,
      life: 0.31 + Math.random() * 0.33,
      vx: r * cos(a),
      vy: r * sin(a) + 2.3,
    })
  }
}
function star(x, y, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const d = i % 2 ? r * 0.31 : r
    ctx.lineTo(x + d * cos((i * TAU) / 8), y + d * sin((i * TAU) / 8) * 1.3)
  }
  ctx.fill()
}
function glints(dt, t) {
  ctx.clearRect(0, 0, width, height)
  drawCanopy(dt, t)
  const r = Math.min(8, scale * 0.151)
  for (const basket of baskets.values()) {
    if (!basket.visible) continue
    const v = basket.position
    if (Math.abs(v.x - hero.x) < 0.87) continue
    const a = project(v.x, v.y - 0.24, v.z),
      b = project(hero.x - hero.face * 0.41, hero.y + 0.68)
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + 0.53 * scale, b.x, b.y)
    ctx.lineWidth = 1.6
    ctx.strokeStyle = '#fff59e'
    ctx.stroke()
  }
  for (const item of level.harvest) {
    if (collected(item.area)) continue
    const a = project(item.x, item.y + 1.15 + 0.085 * sin(t * 2.71))
    star(a.x, a.y, r * 1.42, '#ffb527')
    star(a.x, a.y, r * 0.94, '#fffecc')
    for (let j = 0; j < 4; j++) {
      const alpha = t * 1.45 + j * 1.571
      const pt = project(item.x + cos(alpha) * 0.88, item.y + sin(alpha) * 0.66)
      star(pt.x, pt.y, r * 0.52, '#fff39a')
    }
  }
  for (const p of particles) {
    p.age += dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy -= 10 * dt
    const q = project(p.x, p.y)
    star(q.x, q.y, r * clamp(1 - p.age / p.life), p.color)
  }
  particles = particles.filter((p) => p.age < p.life)
  // Drifting blossom petals at two depths, plus sparks above molten pools.
  for (let i = 0; i < 49; i++) {
    const ph = t * 0.78 + i * 19.82
    const x =
      (((i * 758.4 + t * (7 + (i % 14)) + sin(ph) * 26 - cam.x * scale * (i % 3 ? 0.64 : 1.2)) % width) +
        width) %
      width
    const y =
      (((i * 601.5 + t * (13 + (i % 21)) + cos(ph) * 12 + cam.y * scale * 0.64) % height) + height) % height
    const size = r * (i % 3 ? 0.26 : 0.54)
    ctx.fillStyle = ['#fff8c4ce', '#ffafbdbb', '#fff1b488', '#fff9e4a6'][i % 4]
    ctx.beginPath()
    ctx.ellipse(x, y, size, size * (0.5 + 0.27 * sin(ph)), ph, 0, TAU)
    ctx.fill()
  }
  for (const p of level.pools) {
    if (Math.abs(p.x - cam.x) > width / scale / 2 + p.w) continue
    for (let j = 0; j < p.w * 3; j++) {
      const a = (t * 0.85 + j * 0.829) % 1
      const q = project(p.x + sin(j * 6.63 + p.x + 0.31 * a) * p.w * 0.47, p.y + a * (p.lava ? 2.58 : 0.37))
      star(q.x, q.y, r * 0.55 * sin(a * Math.PI), p.lava ? '#ffb841' : '#dcfffc')
    }
  }
  for (const gate of world.walls) {
    if (onRoof() || hasWings() || Math.abs(hero.x - gate.x) > 12) continue
    const q = project(gate.x - gate.dir * 3.75, gate.y + 0.43)
    ctx.textAlign = 'center'
    ctx.font = '800 15px Nunito, sans-serif'
    ctx.strokeStyle = '#382c49'
    ctx.lineWidth = 5
    ctx.strokeText('3 friends for wings', q.x, q.y)
    ctx.fillStyle = '#fff2b3'
    ctx.fillText('3 friends for wings', q.x, q.y)
  }
}
function draw(dt) {
  follow(dt)
  stream(clock)
  showPlayer(dt, clock)
  scenery(cam.x, cam.y - (onRoof() ? crownY : 0), scale, clock, cam.zone)
  camera.position.set(cam.x, cam.y + sy * 32, cy * 32)
  gl.render(scene, camera)
  glints(dt, clock)
  hud()
}
resize()
resetCamera()
actors.rotation.y = hero.face * 0.57
