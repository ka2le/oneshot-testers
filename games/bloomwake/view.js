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
sun.shadow.mapSize.set(2048, 2048)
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
  portal,
  objects,
  fade,
  areas,
  foes,
  companions = [],
  effects = [],
  sparks = [],
  texts = [],
  shake = 0,
  hurt = 0
function resize() {
  width = innerWidth
  height = innerHeight
  const portrait = height > width
  scale = portrait
    ? Math.max(width / 13.85, Math.min(height / 21.2, width / 11.9))
    : Math.max(height / 16.3, Math.min(width / 23.6, height / 12.88))
  scale = Math.min(scale, width / 15 + 8)
  const w = width / scale / 2,
    h = height / scale / 2
  Object.assign(camera, { left: -w, right: w, top: h, bottom: -h })
  camera.updateProjectionMatrix()
  dpr = Math.min(devicePixelRatio, 2, Math.sqrt(2950000 / (width * height)))
  gl.setPixelRatio(dpr)
  gl.setSize(width, height, false)
  overlay.width = width * dpr
  overlay.height = height * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}
resize()
window.addEventListener('resize', resize)
function screen(p, y = 0) {
  return { x: width * 0.5 + (p.x - cam.x) * scale, y: height * 0.5 + ((p.z - cam.z) * sy - y * cy) * scale }
}
function ground(x, y) {
  return point(cam.x + (x - width * 0.5) / scale, cam.z + (y - height * 0.5) / scale / sy)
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
function playerMesh() {
  if (player) dispose(player.root)
  const root = group(level)
  player = { root, ...heroModel(root, state.items[state.equip]) }
  dynamic(root)
}
function populate() {
  if (level) dispose(level)
  level = group(scene)
  fade = []
  areas = new Map()
  objects = new Map()
  foes = new Map()
  effects = []
  sparks = []
  texts = []
  player = null
  playerMesh()
  const sea = new T.Mesh(plane, new T.MeshBasicMaterial({ color: 0x50cbd7 }))
  sea.rotation.x = -Math.PI / 2
  sea.position.y = -0.7
  sea.scale.set(600, 600, 1)
  level.add(sea)
  for (const l of world.links) bridge(level, l)
  for (const p of world.pools) {
    const o = group(level, p.x, 0.11, p.z)
    circle(o, p.rad, p.rad, 0x55caff, 0.32)
    circle(o, p.rad, 0.055, 0xe3fbff, 0.79)
    for (let i = 0; i < 12; i++) {
      const m = new Batch(),
        x = cos((i * TAU) / 12) * 2.21,
        z = sin((i * TAU) / 12) * 2.21
      m.put('gem', 0xd3fbff, x, 0.1, z, 0.061, 0.16, 0.061)
      m.mesh(o, unlit, false)
    }
  }
  for (const c of world.chests) {
    const root = group(level, c.x, 0, c.z)
    chestModel(root)
    dynamic(root)
    objects.set(c, root)
  }
  for (const e of world.mobs) {
    const root = group(level)
    const actor = { root, ...enemyModel(root, e.type), shade: shadow(level, e.x, e.z, e.boss ? 4.5 : 2) }
    actor.tell = circle(level, 1, 0.063, 0xff5244, 0.95)
    actor.danger = circle(level, 1, 0.995, 0xff5e42, 0.26)
    dynamic(root)
    foes.set(e, actor)
  }
  const exit = group(level, world.exit.x, 0, world.exit.z)
  exit.rotation.y = -world.rooms[0].dir - Math.PI / 2
  arch(exit, biomes[world.rooms.find((r) => r.boss).bio], random(13), true)
  portal = group(exit)
  glow(portal, 0, 2.3, 0, 7, 0x38ffec, 0.9)
  for (let i = 0; i < 3; i++) {
    const ring = circle(portal, 1.3 - i * 0.186, 0.05, 0xb1ffff, 0.95 - i * 0.22)
    ring.rotation.x = 0
    ring.scale.y = 1.48
    ring.position.y = 2.04
  }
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
  companions = [feet]
  Object.assign(cam, { x: hero.x, z: hero.z - 0.56 })
  worldCenter.x = Infinity
  stream()
}
function stream() {
  let changed = false
  for (const r of world.rooms) {
    const d = dist(cam, r)
    if (d < 26 && !areas.has(r)) {
      const area = group(level, r.x, 0, r.z)
      areas.set(r, area)
      terrain(area, r)
      decorate(area, r, fade)
      changed = true
    } else if (d > 39 && areas.has(r)) {
      const area = areas.get(r)
      fade = fade.filter((item) => item.o.parent !== area)
      dispose(area)
      areas.delete(r)
      changed = true
    }
  }
  if (changed || dist(worldCenter, cam) > 6) {
    Object.assign(worldCenter, cam)
    sun.position.set(cam.x - 17, 29, cam.z - 9)
    position(sun.target, cam)
    gl.shadowMap.needsUpdate = true
  }
}
function flash(p, c, amount = 14, speed = 3, y = 1) {
  for (let i = 0; i < amount; i++) {
    const a = Math.random() * TAU,
      d = Math.random() * speed
    sparks.push({
      ...point(p.x, p.z),
      y,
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
  texts.push({ ...point(p.x, p.z), txt, c, big, y, t: 1 })
}
function wave(p, c, r, duration = 0.45, arc = false) {
  const ring = arc
    ? new T.Mesh(
        new T.RingGeometry(0.87, 1, 39, 1, 0.08, Math.PI * 1.21),
        new T.MeshBasicMaterial({ color: c, transparent: true, side: T.DoubleSide, depthWrite: false }),
      )
    : circle(level, 1, 0.042, c)
  if (arc) {
    level.add(ring)
    ring.rotation.order = 'YXZ'
    ring.rotation.x = -Math.PI / 2
    ring.rotation.y = -p.face - 1.99
  }
  position(ring, p, arc ? 0.87 : 0.15)
  effects.push({ ring, r, duration, t: 0, arc })
}
function flowerSpell() {
  const m = new Batch(),
    petals = 10
  for (let i = 0; i < petals; i++) {
    const a = (TAU * i) / petals
    const base = offset(hero, a, 0.19),
      tip = offset(hero, a, 1),
      mid = offset(hero, a, 0.61)
    for (const s of [-1, 1]) {
      const side = offset(mid, a + Math.PI * 0.5, s * 0.16)
      m.tri(
        s > 0 ? 0xffcbec : 0xff9ecf,
        base.x - hero.x,
        0.14,
        base.z - hero.z,
        side.x - hero.x,
        0.16,
        side.z - hero.z,
        tip.x - hero.x,
        0.14,
        tip.z - hero.z,
      )
    }
  }
  const material = unlit.clone()
  material.transparent = true
  material.depthWrite = false
  const ring = m.mesh(level, material, false)
  position(ring, hero, 0.13)
  effects.push({ ring, r: has(4) ? 7.5 : 5, duration: 0.64, t: 0, flower: true })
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
function bar(p, y, value, w, h, c) {
  const pt = screen(p, y)
  ctx.fillStyle = '#392d42e3'
  ctx.beginPath()
  ctx.roundRect(pt.x - w / 2 - 2, pt.y - 2, w + 4, h + 4, 4)
  ctx.fill()
  ctx.fillStyle = c
  ctx.beginPath()
  ctx.roundRect(pt.x - w / 2, pt.y, w * value, h, 2)
  ctx.fill()
}
function draw(dt, t) {
  const lag = 1 - Math.exp(-dt * 9)
  cam.x += (hero.x - cam.x) * lag
  cam.z += (hero.z - 0.56 - cam.z) * lag
  stream()
  camera.position.set(
    cam.x + shake * (Math.random() - 0.5),
    40 * sy,
    cam.z + 40 * cy + shake * (Math.random() - 0.5),
  )
  shake = Math.max(0, shake - 2.6 * dt)
  ctx.clearRect(0, 0, width, height)
  const focus = [hero, ...living(6.5).filter((e) => e.agro || e.boss || hero.target === e)]
  if (dist(hero, world.exit) < 10) focus.push(world.exit)
  for (const c of world.chests) if (!c.open && dist(hero, c) < 7) focus.push(c)
  for (const item of fade) {
    const { o, p, size, height: h } = item
    const hide = focus.some((q) => {
      const dz = p.z - q.z
      return dz > 0.2 && dz < (h * cy) / sy + 1.55 && Math.abs(q.x - p.x) < size + (q.boss ? 1.12 : 0.45)
    })
    if (item.veiled !== hide) {
      item.veiled = hide
      o.traverse((child) => {
        if (child.material === matte || child.material === veiled) child.material = hide ? veiled : matte
        else if (child.material !== shadeMat && (child.isMesh || child.isSprite)) child.visible = !hide
      })
    }
  }
  const { root, body, scarf, feet, sword } = player
  position(root, hero, 0.094)
  position(companions[0], hero, 0.097)
  root.rotation.y = Math.PI / 2 - hero.face
  const run = hero.moving ? sin(t * 16) : 0,
    swing = sin(Math.PI * clamp(hero.swing / 0.29))
  body.position.y = Math.abs(run) * 0.136 + sin(t * 3) * 0.035
  body.rotation.x = hero.dash > 0 ? 0.59 : swing * 0.29 + Math.abs(run) * 0.085
  body.rotation.y = swing * 0.78
  feet[0].rotation.x = run * 0.85
  feet[1].rotation.x = -run * 0.85
  scarf.rotation.x = sin(t * 6) * 0.118 + (hero.moving ? 0.21 : 0)
  scarf.rotation.y = 0.72 + 0.27 * sin(t * 4)
  sword.rotation.set(0.21 + swing * 1.47, 0.15, -0.9 + sin(t * 3) * 0.05 + swing * 1.6)
  position(
    fairy,
    { x: hero.x - 0.95 + sin(t * 1.8) * 0.29, z: hero.z - 0.66 + cos(t * 1.5) * 0.37 },
    1.66 + 0.23 * sin(t * 3),
  )
  for (const [c, obj] of objects) {
    obj.visible = !c.open
    if (!c.open && dist(hero, c) < 18) {
      const p = screen(c, 1.76 + 0.11 * sin(t * 2.7))
      star(p.x, p.y, 9, '#fff78c')
      star(p.x, p.y, 5, '#fff')
    }
  }
  for (const [e, a] of foes) {
    const live = e.hp > 0 && dist(cam, e) < 24
    a.root.visible = a.shade.visible = live
    a.tell.visible = a.danger.visible = live && e.wind > 0
    if (!live) continue
    position(a.shade, e, 0.08)
    position(a.root, e, 0.057)
    a.root.rotation.y = Math.PI / 2 - e.face
    const hop = sin(t * (e.moving ? 13 : 3) + e.phase),
      stretch = (e.hit > 0 ? -0.19 : e.wind > 0 ? -0.175 : 0) + hop * 0.047
    a.body.scale.set(1 - stretch * 0.4, 1 + stretch, 1 - stretch * 0.4)
    a.body.position.y = e.moving ? Math.abs(hop) * 0.209 : 0
    a.body.rotation.x = e.hit > 0 ? -0.29 : e.wind > 0 ? 0.17 : 0
    a.feet.forEach((f, i) => (f.rotation.x = e.moving ? (i ? 1 : -1) * hop * 0.67 : 0))
    if (e.wind > 0) {
      const p = e.aim
      position(a.tell, p, 0.139)
      position(a.danger, p, 0.128)
      a.tell.scale.setScalar(e.radius)
      a.danger.scale.setScalar(e.radius * (1 - e.wind / e.delay))
      if (e.type === 1) {
        const f = 1 - e.wind / e.delay
        const seed = screen(toward(e, p, f), 1.25 * (1 - f) + sin(f * Math.PI) * 1.6)
        star(seed.x, seed.y, scale * 0.21, '#ff6167')
        star(seed.x, seed.y, scale * 0.142, '#fff2bd')
      }
    }
    if ((e.type === 1 || e.boss) && e.moving && Math.random() < dt * 11) {
      flash(e, '#ffb1d9', 1, 0.84, 1.34)
    }
    if (e.hp < e.max || hero.target === e || e.agro) {
      bar(
        e,
        e.boss ? 4.64 : e.type ? 2.16 : 1.75,
        e.hp / e.max,
        e.boss ? 98 : 39,
        e.boss ? 6 : 4,
        hero.target === e ? '#ffb457' : '#ff7165',
      )
    }
  }
  for (const p of hazards) {
    if (!p.view) {
      p.view = group(level, p.x, 0.164, p.z)
      circle(p.view, p.radius, 0.059, 0xff483a)
      p.fill = circle(p.view, p.radius, p.radius, 0xff4b55, 0.41)
    }
    p.fill.scale.setScalar(1 - p.t / 1.04)
  }
  portal.visible = state.boss
  portal.rotation.y = sin(t) * 0.32
  for (const drop of drops) {
    if (!drop.view) {
      const o = group(level, drop.x, 0.16, drop.z)
      const w = group(o, 0, 0.36, 0)
      w.scale.setScalar(0.52)
      w.rotation.z = -0.66
      blade(w, drop.item)
      const c = drop.item.rare ? 0xdd86ff : 0xffe6a1
      glow(o, 0, 0.5, 0, 2.4, c)
      const ray = new Batch()
      ray.rod(c, 0, 0, 0, 0, 2.26, 0, 0.051, 5, true)
      ray.mesh(o, unlit, false)
      dynamic(o)
      drop.view = o
    }
    drop.view.rotation.y = t * 1.55
  }
  if (hero.route.length && !hero.target) {
    const p = screen(hero.route.at(-1), 0.115)
    ctx.strokeStyle = '#fff9d6'
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.ellipse(p.x, p.y, 16 + sin(t * 9) * 3, 9, 0, 0, TAU)
    ctx.stroke()
  }
  for (let i = effects.length - 1; i >= 0; i--) {
    const f = effects[i],
      v = clamp((f.t += dt) / f.duration)
    f.ring.scale.setScalar(f.r * (f.arc ? 0.5 + 0.5 * v : 1 - (1 - v) ** 3))
    f.ring.material.opacity = (1 - v) * (f.flower ? 0.65 : 0.94)
    if (f.flower) f.ring.rotation.y += dt
    if (f.arc) f.ring.rotation.y += dt * 6
    if (v >= 1) {
      dispose(f.ring)
      effects.splice(i, 1)
    }
  }
  gl.render(scene, camera)
  for (const s of sparks) {
    s.x += s.vx * dt
    s.z += s.vz * dt
    s.y += s.vy * dt
    s.vy -= 11 * dt
    s.t -= dt
    const p = screen(s, s.y)
    star(p.x, p.y, s.size * scale * clamp(s.t * 6), s.c)
  }
  sparks = sparks.filter((s) => s.t > 0)
  const petal = '#ffd4d6'
  for (let i = 0; i < 85; i++) {
    const x =
      ((((i * 193.771 + t * (11 + (i % 13)) - cam.x * scale + sin(t + i) * 11) % (width + 40)) + width + 40) %
        (width + 40)) -
      20
    const y =
      ((((i * 98.33 + t * (5 + (i % 23)) - cam.z * scale * sy) % (height + 40)) + height + 40) %
        (height + 40)) -
      20
    ctx.globalAlpha = 0.58 + 0.39 * sin(i + t)
    if (i % 3 === 0) star(x, y, 2 + (i % 4), '#ffffb3')
    else {
      ctx.fillStyle = i % 2 ? petal : '#fff6c1'
      ctx.beginPath()
      ctx.ellipse(x, y, 1.1 + (i % 3), 1 + Math.abs(cos(t + i)) * 1.17, sin(i + t) * 1.9, 0, TAU)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
  for (const n of texts) {
    n.t -= dt
    const p = screen(n, n.y + 1.69 * (1 - n.t) ** 0.6)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '800 ' + (n.big ? 24 : 17) + 'px Nunito, sans-serif'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 4
    ctx.strokeStyle = '#312638b5'
    ctx.fillStyle = n.c
    ctx.globalAlpha = clamp(n.t * 4)
    ctx.strokeText(n.txt, p.x, p.y)
    ctx.fillText(n.txt, p.x, p.y)
  }
  texts = texts.filter((n) => n.t > 0)
  ctx.globalAlpha = 1
  if (hurt > 0) {
    ctx.fillStyle = 'rgba(255,60,55,' + hurt + ')'
    ctx.fillRect(0, 0, width, height)
    hurt -= dt * 0.7
  }
}
