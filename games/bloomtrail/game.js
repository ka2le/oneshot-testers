'use strict'
const SAVE = 'bloomtrail-hollow-1'
function newState() {
  return {
    seed: Math.floor(Math.random() * 2147483647),
    x: 0,
    z: 0,
    face: 1.13,
    zoom: 1,
    sound: true,
    seen: {},
    oldSightings: {},
    friends: [],
    bag: {},
    gear: [],
    picked: {},
    arches: ['0,0'],
    regions: [0],
    target: null,
    started: false,
  }
}
let storageOK = true
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE))
    if (data && Number.isInteger(data.seed) && Number.isFinite(data.x) && Number.isFinite(data.z)) {
      // Older walks stored a single sighting per coat, with the old spawn
      // coordinates. Freeze those points once so later sightings stay seeded.
      if (!data.oldSightings)
        data.oldSightings = Object.fromEntries(
          Object.entries(data.seen || {}).filter(([key]) => !data.friends?.includes(+key)),
        )
      return { ...newState(), ...data }
    }
  } catch {
    storageOK = false
  }
  return newState()
}
let state = load(),
  hero,
  clock = 0,
  paused = false,
  lastSave = 0,
  lastGate = 0,
  blockTime = -5
const keys = new Set(),
  chunks = new Map()
let nearby = [],
  solids = [],
  trail = [],
  followers = [],
  drag
function save() {
  lastSave = clock
  const now = Date.now()
  for (const id in state.picked) if (now >= state.picked[id]) delete state.picked[id]
  Object.assign(state, { x: hero.x, z: hero.z, face: hero.face })
  try {
    localStorage.setItem(SAVE, JSON.stringify(state))
    storageOK = true
  } catch {
    storageOK = false
  }
}
const befriended = (k) => state.friends.includes(k)
const available = (p) =>
  p.kind === 'fruit'
    ? !(state.picked[p.id] > Date.now())
    : p.kind === 'gear'
      ? !has(p.key)
      : !befriended(p.key)
const speed = () => 4.65 * (1 + (has(0) ? 0.25 : 0) + (has(4) ? 0.2 : 0) + (has(5) ? 0.3 : 0))
const inReach = (p) => (p.kind === 'animal' ? 2.35 : 1.28)
const canReach = (p) => dist(hero, p) < inReach(p) && !gate(surface(p))
const visibleItems = () => nearby.filter(available)
function actionTarget() {
  const options = visibleItems().filter(canReach)
  return (
    nearest(
      hero,
      options.filter((p) => p.kind === 'animal' && state.bag[diet(p.key)]),
    ) || nearest(hero, options)
  )
}
function stopWalk() {
  hero.route = []
  hero.target = null
  hero.moving = false
}
function recall(p) {
  stopWalk()
  Object.assign(hero, point(p.x, p.z), { face: 1.3 })
  trail = [point(p.x, p.z)]
  for (const f of followers) Object.assign(f, point(p.x, p.z))
  centerCamera()
  stream()
  flash(hero, '#ffffaf', 28, 4)
  chime()
  save()
}
function start() {
  setupWorld(state.seed, state.oldSightings)
  hero = { x: state.x, z: state.z, face: state.face, route: [], moving: false, target: null }
  clock = lastSave = musicTime = 0
  lastGate = 0
  blockTime = -5
  followers = []
  populate()
  // An old save can now be underneath a tree. Step just outside its trunk.
  if (!clear(hero)) {
    for (let n = 1; n <= 96; n++) {
      const p = offset(hero, n * 2.4, Math.sqrt(n) * 0.35)
      if (!clear(p)) continue
      Object.assign(hero, p)
      centerCamera()
      break
    }
  }
  trail = [point(hero.x, hero.z)]
  if (state.target?.kind === 'fruit') {
    const t = state.target
    const sites = population(Math.round(t.x / SPAN), Math.round(t.z / SPAN))
    if (!sites.some((q) => q.kind === 'fruit' && q.key === diet(t.key) && dist(t, q) < 0.01))
      trackFruit(t.key)
  }
  for (const key of state.friends) addFriend(key, hero)
  save()
}
function pointTo(p, label, kind, key) {
  state.target = { x: p.x, z: p.z, label, kind, key }
  if (kind === 'pin') state.pin = state.target
}
function trackAnimal(key) {
  const p = state.seen[key]
  if (p && !befriended(key)) pointTo(p, animalName(key), 'animal', key)
}
function fruitSite(key) {
  const id = diet(key)
  const bio = fruits[id % fruits.length].bio
  const matches = (q) => q.kind === 'fruit' && q.key === id
  const sites = sanctuaries.filter(matches)
  // Search the seed for nearby fruit, even beyond the loaded scenery.
  // A refuge is always available as a fallback for a rare shiny diet.
  const x = Math.round(hero.x / SPAN),
    z = Math.round(hero.z / SPAN)
  const range = id >= fruits.length ? 5 : 3
  for (let i = x - range; i <= x + range; i++)
    for (let j = z - range; j <= z + range; j++)
      if (region(i, j) === bio) sites.push(...population(i, j).filter(matches))
  const now = Date.now()
  const ripe = sites.filter((q) => !(state.picked[siteId(q)] > now))
  return nearest(hero, ripe) || nearest(hero, sites)
}
function trackFruit(key) {
  const p = fruitSite(key)
  if (p) pointTo(p, foodName(diet(key)), 'fruit', key)
}
function interact(p) {
  if (!p || !available(p) || !canReach(p)) return
  const k = p.key
  if (p.kind === 'animal') {
    hero.face = angle(hero, p)
    const id = diet(k)
    state.seen[k] = point(p.x, p.z)
    if (!state.bag[id]) {
      trackFruit(k)
      notify('Look for ' + foodName(id) + ' in ' + biomes[fruits[id % fruits.length].bio].name + '.', 3.3)
      tone(430, 0.28, 0.05, 580)
      save()
      return
    }
    state.bag[id]--
    state.friends.push(k)
    if (['animal', 'fruit'].includes(state.target?.kind) && state.target.key === k) state.target = null
    addFriend(k, p)
    flash(p, '#ffb0ca', 27, 3)
    chime()
    notify(
      state.friends.length === species.length * 4
        ? 'All ' + state.friends.length + ' friends are walking with you!'
        : animalName(k) + ' joined you!',
      3,
    )
  } else if (p.kind === 'gear') {
    state.gear.push(k)
    if (typeof celebratePick === 'function') celebratePick('gear', k, p)
    if (state.target?.kind === 'gear' && state.target.key === k) state.target = null
    notify(equipment[k][0] + '  ·  ' + equipment[k][1], 3.7)
    flash(p, '#ffdd78', 25, 4)
    chime()
  } else {
    state.bag[k] = (state.bag[k] || 0) + 1
    if (typeof celebratePick === 'function') celebratePick('fruit', k, p)
    state.picked[p.id] = Date.now() + 150000
    flash(p, p.gold ? '#ffde5b' : '#fffbab', 13, 2, 0.61)
    tone(523, 0.3, 0.05, 830)
    tone(784, 0.32, 0.034, 1047, 'sine', 0.09)
    if (state.target?.kind === 'fruit' && diet(state.target.key) === k) {
      trackAnimal(state.target.key)
      if (dist(hero, state.target) > 4) notify(foodName(k) + '  ·  Return to ' + state.target.label)
    } else label(p, '+1 ' + foodName(k), p.gold ? '#ffe77a' : '#fffbe1')
  }
  save()
}
function blocked(id) {
  if (!id || (id === lastGate && clock - blockTime < 3.8)) return
  lastGate = id
  blockTime = clock
  notify('Need ' + equipment[id][0] + '  ·  ' + equipment[id][2], 3.7)
}
function clear(p) {
  if (gate(surface(p))) return false
  return !solids.some((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < q.r * q.r)
}
function line(a, b) {
  const n = Math.ceil(dist(a, b) / 0.19)
  for (let i = 1; i <= n; i++) if (!clear(toward(a, b, i / n))) return false
  return true
}
// Local eight-way search for taps, with a bound independent of world size.
// Searching from the hero's exact point keeps narrow bridges reachable.
function routeTo(a, b) {
  if (line(a, b)) return [point(b.x, b.z)]
  const first = { ...point(a.x, a.z), i: 0, j: 0, cost: 0 }
  const frontier = [first],
    visited = new Set([0])
  let best = first,
    score = dist(a, b)
  for (let step = 0; frontier.length && step < 2300 && score > 0.38; step++) {
    let pick = 0
    for (let i = 1; i < frontier.length; i++) if (frontier[i].rank < frontier[pick].rank) pick = i
    const p = frontier[pick]
    frontier[pick] = frontier.at(-1)
    frontier.pop()
    for (let i = p.i - 1; i <= p.i + 1; i++)
      for (let j = p.j - 1; j <= p.j + 1; j++) {
        const key = i * 2048 + j
        if (visited.has(key)) continue
        const q = point(a.x + i * 0.5, a.z + j * 0.5)
        if (!clear(q) || !clear(toward(p, q, 0.5))) continue
        visited.add(key)
        const d = dist(q, b),
          cost = p.cost + dist(p, q)
        frontier.push(Object.assign(q, { i, j, prev: p, cost, rank: cost + d * 1.35 }))
        if (d < score) {
          score = d
          best = q
        }
      }
  }
  const route = []
  for (let p = best; p.prev; ) {
    route.unshift(point(p.x, p.z))
    let q = p.prev
    while (q.prev && line(p, q.prev)) q = q.prev
    p = q
  }
  return route
}
function go(p, target = null) {
  stopWalk()
  const g = gate(surface(p))
  if (g) blocked(g)
  if (target && canReach(target)) return interact(target)
  hero.route = routeTo(hero, p)
  hero.target = target
}
function move(dt) {
  const down = (a, b) => +(keys.has(a) || keys.has(b))
  let x = down('d', 'arrowright') - down('a', 'arrowleft'),
    z = down('s', 'arrowdown') - down('w', 'arrowup')
  if (drag?.active) {
    x = drag.dx
    z = drag.dz / sy
  }
  let length = speed() * dt * (drag?.active ? drag.strength : 1)
  const steering = !!(x || z)
  if (steering) stopWalk()
  else if (hero.route.length) {
    const q = hero.route[0]
    x = q.x - hero.x
    z = q.z - hero.z
    if (Math.hypot(x, z) <= length) {
      length = Math.hypot(x, z)
      hero.route.shift()
    }
  }
  hero.moving = false
  if (x || z) {
    hero.face = Math.atan2(z, x)
    const p = offset(hero, hero.face, length)
    if (clear(p)) Object.assign(hero, p)
    else {
      blocked(gate(surface(p)))
      if (!steering) return stopWalk()
      if (x && clear(point(p.x, hero.z))) hero.x = p.x
      else if (z && clear(point(hero.x, p.z))) hero.z = p.z
      else return
    }
    hero.moving = true
    if (dist(hero, trail[0]) > 0.27) {
      trail.unshift(point(hero.x, hero.z))
      if (trail.length > 110) trail.pop()
    }
  }
}
function tick(dt) {
  clock += dt
  move(dt)
  const s = surface(hero)
  if (!state.regions.includes(s.bio)) {
    state.regions.push(s.bio)
    chime()
    notify('Discovered ' + biomes[s.bio].name)
  }
  const i = Math.round(hero.x / SPAN),
    j = Math.round(hero.z / SPAN),
    id = keyOf(i, j)
  if (!state.arches.includes(id) && dist(centerOf(i, j), hero) < 4.2) {
    state.arches.push(id)
    notify('Arch awakened  ·  Return here from the map')
    flash(hero, '#80ffe6', 28, 4)
    chime()
    save()
  }
  if (hero.target) {
    const p = hero.target
    if (!available(p)) stopWalk()
    else if (canReach(p)) {
      stopWalk()
      interact(p)
    } else if (!hero.route.length) {
      blocked(gate(surface(p)))
      stopWalk()
    }
  }
  for (const p of nearby) {
    if (!available(p)) continue
    const d = dist(hero, p)
    if (p.kind === 'animal') {
      if (d < 7.4 && !state.seen[p.key] && !gate(surface(p))) state.seen[p.key] = point(p.x, p.z)
    } else if (d < 0.98 && !gate(surface(p))) interact(p)
  }
  if (['pin', 'arch'].includes(state.target?.kind) && dist(state.target, hero) < 2.5) state.target = null
  if (clock - lastSave > 3) save()
  music()
}
