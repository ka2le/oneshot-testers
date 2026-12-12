'use strict'
const SAVE = 'bloomwake-hollow-v1'
const branches = [
  [
    'blade',
    'Sunsteel',
    ['Keen edge', 'Every slash deals 25% more damage.'],
    ['Long reach', 'Cut a wider arc and reach 35% farther.'],
    ['Third sun', 'Every third slash deals 270% damage.'],
  ],
  [
    'bloom',
    'Starbloom',
    ['Deep roots', 'Gain 30 maximum health.'],
    ['Wild garden', 'Starbloom reaches 50% farther and hits twice as hard.'],
    ['Nectar', 'Restore 6 health for every foe defeated.'],
  ],
  [
    'dash',
    'Windstep',
    ['Fleet feet', 'Walk 20% faster and dodge twice as often.'],
    ['Slipstream', 'Windstep cuts through foes for triple weapon damage.'],
    ['Afterglow', 'Windstep restores 15 mana and protects you for another second.'],
  ],
]
function newState(depth = 1) {
  return {
    seed: (Math.random() * 1e9) | 0,
    depth,
    level: 1,
    xp: 0,
    learned: [],
    items: [{ name: 'Dawnleaf', dmg: 13, kind: 0 }],
    equip: 0,
    fallen: [],
    opened: [],
    seen: [0],
    boss: false,
    started: false,
    x: 0,
    z: 0,
    hp: 100,
    mp: 60,
    sound: true,
  }
}
let storageOK = true
function load() {
  try {
    return JSON.parse(localStorage.getItem(SAVE)) || newState()
  } catch {
    storageOK = false
    return newState()
  }
}
let state = load(),
  world,
  hero,
  drops = [],
  room,
  paused = false,
  holding = false,
  keys = new Set(),
  begun = false
let clock = 0,
  quiet = 0,
  checkpoint = 0,
  dirty = false,
  regen = 0,
  transition = 0,
  hazards = []
const has = (i) => state.learned.includes(i),
  points = () => Math.min(9, state.level - 1) - state.learned.length
const maxHP = () => 100 + (state.level - 1) * 9 + (has(3) ? 30 : 0),
  need = () => 42 + (state.level - 1) * 19
const weapon = () => state.items[state.equip],
  power = () => Math.round((weapon().dmg + (state.level - 1) * 1.6) * (has(0) ? 1.25 : 1))
const reach = () => (weapon().kind === 1 ? 2.77 : 2.3) * (has(1) ? 1.35 : 1)
function save() {
  Object.assign(state, {
    x: hero.x,
    z: hero.z,
    hp: hero.hp,
    mp: hero.mp,
    loot: drops.map(({ x, z, item }) => ({ x, z, item })),
    cool: [hero.dodge, hero.bloom],
  })
  try {
    localStorage.setItem(SAVE, JSON.stringify(state))
    storageOK = true
  } catch {
    storageOK = false
  }
  dirty = false
}
function start() {
  world = dungeon(state.seed, state.depth)
  for (const e of world.mobs) if (state.fallen.includes(e.id)) e.hp = 0
  for (const c of world.chests) c.open = state.opened.includes(c.id)
  hero = {
    x: state.x,
    z: state.z,
    hp: state.hp,
    mp: state.mp,
    face: 1.13,
    swing: 0,
    rate: 0,
    dodge: state.cool?.[0] || 0,
    bloom: state.cool?.[1] || 0,
    dash: 0,
    inv: 0,
    route: [],
    combo: 0,
  }
  if (!world.clear(hero)) {
    hero.x = hero.z = 0
  }
  room = nearest(hero, world.rooms)
  if (hero.hp <= 0) revive()
  drops = (state.loot || []).map((d) => ({ ...d }))
  hazards = []
  begun = false
  quiet = 0
  transition = 0
  populate()
}
function descend() {
  const s = newState(state.depth + 1)
  Object.assign(state, {
    ...s,
    sound: state.sound,
    items: state.items,
    equip: state.equip,
    learned: state.learned,
    level: state.level,
    xp: state.xp,
    started: true,
    hp: maxHP(),
    loot: [],
    cool: [0, 0],
  })
  start()
  save()
  closePanel()
  notify('Depth ' + state.depth + '  ·  A new path grows')
}
let audio,
  musicTime = 0,
  note = 0
function unlock() {
  if (!state.sound) return
  try {
    if (!audio && window.AudioContext) audio = new AudioContext()
    if (audio?.state === 'suspended') audio.resume().catch(() => {})
  } catch {}
}
function tone(hz, len = 0.14, vol = 0.035, end = hz, type = 'sine', delay = 0) {
  if (!audio || !state.sound) return
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime + delay
  o.type = type
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(end, t + len)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g)
  g.connect(audio.destination)
  o.start(t)
  o.stop(t + len + 0.01)
}
function chime() {
  ;[523, 659, 784, 1046].forEach((n, i) => tone(n, 0.67, 0.042, n, 'sine', i * 0.086))
}
function music() {
  if (clock < musicTime || !audio || !state.sound) return
  const n = [392, 494, 587, 740, 659, 587, 494, 440, 330, 392, 494, 587, 659, 740, 880, 587][note % 16]
  tone(n, 1.67, 0.019)
  if (note % 4 === 0) tone(n / 4, 3.8, 0.028)
  note++
  musicTime = clock + (note % 4 === 0 ? 1.82 : 0.61)
}
function gain(xp) {
  state.xp += xp
  while (state.xp >= need()) {
    state.xp -= need()
    state.level++
    hero.hp = maxHP()
    hero.mp = 60
    chime()
    wave(hero, 0xffcf5a, 3.6, 0.81)
    flash(hero, '#ffff94', 32, 4)
    notify('Level ' + state.level + (points() ? '  ·  Learn a skill' : '  ·  Health restored'))
  }
}
function makeDrop(p, rare) {
  const kind = Math.floor(Math.random() * 3)
  const item = {
    kind,
    rare,
    name:
      (rare ? ['Moonlit ', 'Petalstorm ', 'Starlit '] : ['Thistle ', 'Alder ', 'Briar '])[
        (Math.random() * 3) | 0
      ] + ['Fang', 'Glaive', 'Needle'][kind],
    dmg: Math.round(
      11 +
        (state.depth - 1) * 6 +
        Math.random() * 4 +
        state.level * 0.7 +
        (rare ? 6 : 0) -
        (kind === 2 ? 2 : 0),
    ),
    affix: rare ? 1 + ((Math.random() * 3) | 0) : 0,
  }
  drops.push({ x: p.x, z: p.z, item })
  flash(p, rare ? '#e1a4ff' : '#ffe796', 25)
}
function collect(d) {
  state.items.push(d.item)
  state.fresh = true
  if (d.view) dispose(d.view)
  drops.splice(drops.indexOf(d), 1)
  label(hero, (d.item.rare ? 'Rare · ' : '') + d.item.name, d.item.rare ? '#ffd3ff' : '#fff3ad', false, 2.4)
  tone(880, 0.4)
  tone(1320, 0.31, 0.024, 1320, 'sine', 0.09)
  dirty = true
}
function openChest(c) {
  if (c.open) return
  c.open = true
  state.opened.push(c.id)
  chime()
  makeDrop(c, c.rare || c.id === 0 || Math.random() < 0.58)
  collect(drops.at(-1))
  hero.hp = Math.min(maxHP(), hero.hp + 30)
  flash(c, '#ffe9a7', 29)
  notify('Weapon added to your pack')
  dirty = true
}
function hit(e, n, crit = false) {
  if (e.hp <= 0) return
  const before = e.hp
  if (weapon().affix === 1 && Math.random() < 0.27) {
    n *= 2
    crit = true
  }
  e.hp -= Math.ceil(n)
  e.hit = 0.145
  e.agro = true
  flash(e, crit ? '#fff46d' : '#fffbd9', 9)
  label(e, Math.ceil(n) + (crit ? '!' : ''), crit ? '#fff28d' : '#fff8df', crit, e.boss ? 4.3 : 1.8)
  tone(170, 0.116, 0.048, 64, 'triangle')
  if (e.boss && e.hp > 0 && e.hp <= e.max / 2 && before > e.max / 2) {
    notify('The Elder calls the roots')
    rootBurst(e)
  }
  if (e.hp > 0) return
  state.fallen.push(e.id)
  dirty = true
  if (hero.target === e) {
    stopWalk()
    hero.chain = true
  }
  if (has(5)) hero.hp = Math.min(maxHP(), hero.hp + 6)
  flash(e, '#ffd7fa', 21, 4, 0.65)
  wave(e, 0xec99e4, 1.43)
  const xp = e.boss ? 120 : e.type === 3 ? 28 : 18
  gain(xp)
  label(e, '+' + xp + ' XP', '#fff695', false, 0.86)
  if (e.boss) {
    clearRoots()
    state.boss = true
    makeDrop(e, true)
    collect(drops.at(-1))
    notify('The Elder sleeps  ·  Enter the glowing arch', 5)
  } else {
    if (e.type === 1) {
      // The groveflowers on these predators scatter restorative pollen.
      flash(e, '#ffadd8', 24, 3.8, 1.4)
      hero.hp = Math.min(maxHP(), hero.hp + 8)
      label(hero, '+8', '#b6ffba', false, 2.13)
    }
    if (Math.random() < 0.32) makeDrop(e, Math.random() < 0.25)
  }
}
function clearRoots() {
  for (const p of hazards) if (p.view) dispose(p.view)
  hazards = []
}
function rootBurst(e) {
  const heading = angle(e, hero)
  for (let i = 0; i < 6; i++) {
    const p = offset(e, heading + (i * TAU) / 6, 2.65)
    hazards.push({ ...p, t: 1.04, radius: 1.32 })
  }
  tone(122, 0.77, 0.07, 54, 'triangle')
}
function roots(dt) {
  for (const p of hazards) {
    p.t -= dt
    if (p.t > 0) continue
    if (p.view) dispose(p.view)
    if (dist(hero, p) < p.radius) hurtHero(17 + state.depth * 3)
    flash(p, '#ff8777', 14, 3, 0.12)
    wave(p, 0xf26c74, p.radius, 0.32)
  }
  hazards = hazards.filter((p) => p.t > 0)
}
const living = (r, p = hero) => world.mobs.filter((e) => e.hp > 0 && dist(e, p) < r)
function hurtHero(n) {
  if (hero.inv > 0 || hero.hp <= 0) return
  hero.hp = Math.max(0, hero.hp - n)
  hero.inv = 0.47
  hurt = 0.22
  shake = 0.24
  tone(143, 0.3, 0.06, 58, 'triangle')
  label(hero, '−' + n, '#ffb2a1', true, 2.4)
  quiet = 0
  dirty = true
  if (!hero.hp) panel('fallen')
}
function stopWalk() {
  hero.route = []
  hero.target = null
  hero.chain = false
  hero.moving = false
}
function go(p, target = null) {
  hero.route = world.path(hero, p)
  hero.target = target
  hero.chain = false
  hero.repath = 0.2
  if (hero.route.length) hero.face = angle(hero, hero.route[0])
}
function primary() {
  const foe = nearest(hero, living(11))
  if (foe) {
    if (hero.target !== foe) go(foe, foe)
    if (dist(hero, foe) < reach()) slash()
  } else slash()
}
function slash() {
  if (hero.rate > 0 || hero.dash > 0) return
  const combo = ++hero.combo % 3 === 0,
    rare = weapon().rare
  hero.rate = weapon().kind === 2 ? 0.32 : 0.44
  hero.swing = 0.29
  wave(hero, rare ? 0x90ffff : 0xfff8d6, reach(), 0.23, true)
  tone(530, 0.17, 0.029, 74, 'triangle')
  let count = 0
  for (const e of living(reach() + 0.36)) {
    const d = dist(e, hero)
    if (d > reach() + (e.boss ? 0.34 : 0)) continue
    if (!combo && !has(1) && d > 1.3 && Math.cos(angle(hero, e) - hero.face) < -0.13) continue
    hit(e, power() * (combo ? (has(2) ? 2.7 : 1.45) : 1), combo)
    count++
  }
  if (count) {
    shake = combo ? 0.235 : 0.105
    if (weapon().affix === 2) hero.hp = Math.min(maxHP(), hero.hp + 3)
    hero.mp = Math.min(60, hero.mp + (weapon().affix === 3 ? 10 : 4))
  }
}
function act(name) {
  if (paused) return
  begun = state.started = true
  unlock()
  if (name === 'attack') {
    primary()
    return
  }
  if (hero[name === 'dash' ? 'dodge' : 'bloom'] > 0) return
  if (name === 'dash') {
    hero.dodge = has(6) ? 1.12 : 2.25
    hero.dash = 0.18
    hero.inv = has(8) ? 1.35 : 0.35
    if (has(8)) hero.mp = Math.min(60, hero.mp + 15)
    hero.cut = new Set()
    stopWalk()
    wave(hero, 0x88ffec, 1.75)
    tone(330, 0.22, 0.038, 1090)
  } else {
    if (hero.mp < 24) return notify('Starbloom needs 24 mana')
    hero.bloom = 4.2
    hero.mp -= 24
    const radius = has(4) ? 7.5 : 5
    hero.hp = Math.min(maxHP(), hero.hp + 24)
    flowerSpell()
    wave(hero, 0xff91ef, radius, 0.56)
    wave(hero, 0xffef99, radius * 0.85, 0.68)
    flash(hero, '#ffbcf8', 58, 10)
    chime()
    shake = 0.25
    for (const e of living(radius)) hit(e, power() * (has(4) ? 4.5 : 2.25), true)
  }
  dirty = true
}
function revive() {
  clearRoots()
  const spawn = room?.id && state.seen.includes(room.id) && !room.boss ? room : world.rooms[0]
  Object.assign(hero, { x: spawn.x, z: spawn.z, hp: maxHP(), mp: 60, inv: 3, bloom: 0, dash: 0 })
  stopWalk()
  for (const e of world.mobs) {
    e.agro = false
    e.wind = 0
    Object.assign(e, e.home)
  }
  begun = false
  dirty = true
}
function step(p, a, d) {
  const q = offset(p, a, d)
  if (!world.clear(q)) return false
  Object.assign(p, q)
  return true
}
function walk(p, route, d) {
  while (route.length && dist(p, route[0]) < 0.006) route.shift()
  if (!route.length) return false
  p.face = angle(p, route[0])
  if (step(p, p.face, Math.min(d, dist(p, route[0])))) return true
  if (dist(p, route[0]) < 0.4) {
    Object.assign(p, route.shift())
    return true
  }
  route.length = 0
  return false
}
function updateHero(dt) {
  for (const k of ['rate', 'swing', 'dodge', 'bloom', 'inv', 'repath']) hero[k] -= dt
  const axis = (a, b) => Number(keys.has(a) || keys.has(b))
  const x = axis('d', 'arrowright') - axis('a', 'arrowleft'),
    z = axis('s', 'arrowdown') - axis('w', 'arrowup')
  hero.moving = false
  if (hero.dash > 0) {
    hero.dash -= dt
    step(hero, hero.face, dt * 22)
    flash(hero, '#adfff2', 4, 1.46, 0.48)
    if (has(7))
      for (const e of living(1.88))
        if (!hero.cut.has(e)) {
          hero.cut.add(e)
          hit(e, power() * 3, true)
        }
  } else {
    if (holding || keys.has('e')) primary()
    if (hero.chain) {
      const e = nearest(hero, living(reach() + 1.37))
      if (e) go(e, e)
      else hero.chain = false
    }
    const speed = (has(6) ? 6.9 : 5.75) * dt
    if (x || z) {
      stopWalk()
      hero.face = Math.atan2(z, x)
      hero.moving = step(hero, hero.face, speed)
    } else if (hero.target?.hp > 0) {
      const e = hero.target,
        d = dist(hero, e)
      if (d < reach() - 0.06 && world.line(hero, e)) {
        hero.face = angle(hero, e)
        slash()
      } else {
        if (hero.repath <= 0) go(e, e)
        hero.moving = walk(hero, hero.route, speed)
      }
    } else if (hero.route.length) hero.moving = walk(hero, hero.route, speed)
  }
  if (hero.moving || hero.dash > 0) dirty = true
  for (const c of world.chests) if (!c.open && dist(hero, c) < 1.53) openChest(c)
  for (const d of [...drops]) if (dist(hero, d) < 1.72) collect(d)
  if (dist(hero, world.exit) < 1.56) {
    if (state.boss) {
      stopWalk()
      panel('gate')
      return
    }
    if (clock > transition) {
      notify('Defeat the Hollow Elder to open the arch')
      transition = clock + 4
    }
  }
  const r = nearest(hero, world.rooms)
  if (r !== room) {
    room = r
    if (!state.seen.includes(r.id)) {
      state.seen.push(r.id)
      notify(
        r.boss
          ? 'Hollow Elder'
          : r.bonus
            ? 'A rare cache lies here'
            : r.bio === 3
              ? 'Blue pools slow your pursuers'
              : biomes[r.bio].season + ' territory',
      )
    }
  }
}
function enemy(e, dt) {
  e.hit -= dt
  const d = dist(hero, e)
  if (!e.agro && d > (e.boss ? 8.2 : e.type === 3 ? 5 : 3.26)) return
  e.agro = true
  e.moving = false
  const slowed = world.pools.some((p) => dist(p, e) < p.rad)
  if (slowed) dt *= 0.42
  if (d < 7) quiet = 0
  if (e.wind > 0) {
    e.wind -= dt
    if (e.wind <= 0) {
      if (e.type === 2 || e.type === 3) {
        if (world.line(e, e.aim)) {
          Object.assign(e, e.aim)
          flash(e, '#a8f4ff', 14)
        }
      }
      wave(e.aim, 0xfa6b62, e.radius, 0.29)
      if (dist(hero, e.aim) < e.radius + 0.12)
        hurtHero(Math.round((e.boss ? 22 : e.type === 3 ? 14 : 9) * (0.84 + 0.16 * state.depth)))
      e.cool = e.boss ? 0.74 : 1.06 + e.phase * 0.06
      if (e.boss && e.hp <= e.max / 2) rootBurst(e)
    }
    return
  }
  const range = [1.29, 5.5, 4, 3.4, 2.46][e.type]
  e.cool -= dt
  if (d > 10.5 || dist(e, e.home) > 10) {
    e.agro = false
    e.route = null
    Object.assign(e, e.home)
  } else if (d <= range && world.line(e, hero)) {
    e.face = angle(e, hero)
    if (e.cool <= 0) {
      e.delay = e.wind = e.boss ? 0.82 : e.type ? 0.72 : 0.51
      e.aim = e.type === 0 || e.boss ? point(e.x, e.z) : point(hero.x, hero.z)
      e.radius = [1.74, 1.24, 1.3, 1.44, 3.26][e.type]
    }
  } else {
    e.next = (e.next || 0) - dt
    if (e.next <= 0 || !e.route) {
      e.route = world.path(e, hero)
      e.next = 0.29
    }
    e.moving = walk(e, e.route, (e.boss ? 2.7 : e.type === 0 ? 1.86 : 2.22) * dt)
    for (const q of living(1.1, e)) if (q !== e) step(e, angle(q, e), dt * 0.87)
  }
}
function tick(dt) {
  if (paused) return
  clock += dt
  music()
  if (!begun) return
  updateHero(dt)
  if (paused) return
  quiet += dt
  regen += dt
  for (const e of world.mobs) if (e.hp > 0 && !paused) enemy(e, dt)
  if (!paused && hazards.length) roots(dt)
  if (regen > 0.25 && !paused) {
    if (quiet > 4.5) hero.hp = Math.min(maxHP(), hero.hp + 1.6)
    hero.mp = Math.min(60, hero.mp + 1.38)
    regen = 0
  }
  checkpoint += dt
  if (checkpoint > 0.95) {
    if (dirty) save()
    checkpoint = 0
  }
}
