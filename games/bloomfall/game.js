'use strict'
const slot = 'bloomfall-keep-v1'
let storageOK = true
function newRun() {
  return {
    seed: Math.floor(Math.random() * 2147483647),
    at: 0,
    x: 0,
    face: 1,
    picked: [],
    friends: [],
    visited: [0],
    sound: true,
    started: false,
    time: 0,
  }
}
function loadRun() {
  try {
    const data = JSON.parse(localStorage.getItem(slot))
    if (
      Number.isInteger(data?.seed) &&
      ['picked', 'friends', 'visited'].every(
        (k) => Array.isArray(data[k]) && data[k].every((i) => regions[i]),
      )
    )
      return { ...newRun(), ...data }
  } catch {
    storageOK = false
  }
  return newRun()
}
function saveRun() {
  try {
    localStorage.setItem(slot, JSON.stringify(state))
    storageOK = true
  } catch {
    storageOK = false
  }
}
let state = loadRun(),
  world,
  level,
  hero,
  clock = 0,
  paused = false
let lost = 0,
  lastSaved = 0,
  groundTime = 0,
  area = 0,
  wonAt = -Infinity,
  promptUntil = 0
const befriended = (i) => state.friends.includes(i)
const collected = (i) => state.picked.includes(i)
const hasWings = () => state.friends.length >= 3
const openKeep = () => state.friends.length >= 5
const onRoof = () => level.upper
const fruitName = (i) => fruits[regions[i].type].name
const friendName = (i) => species[regions[i].type].name
const archX = (i) => (i === 5 ? world.crown.x : world.dens[i].arch)
function selectLayer(upper) {
  const members = (a) => a.filter((f) => (f.area === 5) === upper)
  level = {
    upper,
    tamed: befriended(5),
    floors: members(world.floors),
    traps: members(world.traps),
    pools: members(world.pools),
    dens: members(world.dens),
    harvest: members(world.harvest),
  }
  level.left = Math.min(...level.floors.map((f) => f.l)) + 0.48
  level.right = Math.max(...level.floors.map((f) => f.r)) - 0.48
  for (const h of level.traps) delete h.woke
}
function restore() {
  const f = world.floors[state.at] || world.home
  selectLayer(f.area === 5)
  hero = place(f, clamp(state.x, f.l + 0.72, f.r - 0.72), state.face)
  area = f.area
  groundTime = lost = 0
}
function startWorld() {
  world = kingdom(state.seed)
  if (openKeep() && !state.visited.includes(5)) state.visited.push(5)
  restore()
}
startWorld()

function remember(f, x, face = hero.face) {
  const changed = state.at !== f.id
  state.at = f.id
  state.x = clamp(x, f.l + 0.85, f.r - 0.85)
  state.face = face
  if (changed) saveRun()
}
function travel(i) {
  if (!state.visited.includes(i)) return
  const f = i === 5 ? world.crown : world.dens[i].floor
  remember(f, i === 0 ? 0 : archX(i), i === 2 || i === 4 ? -1 : 1)
  restore()
  resetCamera()
  clearInput()
  notify('Arrived at ' + regions[i].name, 1.65)
  burst(hero.x, hero.y + 0.7, '#acffea', 30)
  chime()
  saveRun()
}
function vanish(cause) {
  lost = 0.34
  burst(hero.x, hero.y + 0.68, '#ffdc83', 24)
  tone(300, 0.28, 0.05, 78, 'triangle')
  const tips = {
    thorns: 'Jump over the thorn bed',
    maw: 'The Elder bites! Run beneath its teeth.',
    swing: 'Run under the pod as it swings up',
    lava: 'Hold jump to cross wider gaps',
    water: 'Move as you jump. Hold for more height.',
  }
  if (clock > promptUntil) {
    notify(tips[cause], 2.3)
    promptUntil = clock + 4
  }
}
function stepSound(event) {
  if (event === 'jump' || event === 'flap') {
    const extra = event === 'flap'
    burst(hero.x, hero.y, extra ? '#b1fff2' : '#fffad3', extra ? 16 : 6)
    tone(extra ? 580 : 320, 0.15, 0.026, extra ? 1100 : 650)
  } else if (event === 'grab') {
    burst(hero.x + hero.face * 0.4, hero.y + 0.82, '#ffce80', 5)
    tone(410, 0.095, 0.023, 530)
  } else {
    tone(134, 0.08, 0.026, 74, 'triangle')
    burst(hero.x, hero.y, '#ffe4ad', 5)
  }
}
function offer(d) {
  const i = d.area
  state.friends.push(i)
  d.fedAt = clock
  burst(d.x, d.y + 0.78, '#ffb2b3', 28)
  chime()
  let message
  switch (state.friends.length) {
    case 1:
      message = 'First friend! Explore both sides of the court.'
      break
    case 2:
      message = 'One more friend unlocks a second jump'
      break
    case 3:
      message = 'Wings unfurled! Jump again in the air.'
      break
    case 4:
      message = 'One more friend opens the Crown'
      break
    case 5:
      message = 'The Crown is open! Travel there from the map.'
      state.visited.push(5)
      break
    case 6:
      message = 'The hungry roots let go.'
      level.tamed = true
      wonAt = clock
      break
  }
  notify(message, 4)
  saveRun()
}
function interact() {
  for (const fruit of level.harvest) {
    const i = fruit.area
    if (
      !collected(i) &&
      Math.abs(hero.x - fruit.x) < 0.92 &&
      fruit.y > hero.y - 0.23 &&
      fruit.y < hero.y + 1.99
    ) {
      state.picked.push(i)
      burst(fruit.x, fruit.y, '#fff3a7', 21)
      tone(780, 0.32, 0.04, 825)
      tone(1046, 0.49, 0.04, 1140, 'sine', 0.1)
      notify('Bring the ' + fruitName(i) + ' to the ' + friendName(i), 3.2)
      saveRun()
    }
  }
  for (const d of level.dens) {
    if (Math.abs(hero.x - d.x) > 1.45 || Math.abs(hero.y - d.y) > 1.65) continue
    if (!befriended(d.area) && collected(d.area)) offer(d)
  }
  if (
    !onRoof() &&
    hero.floor === world.home &&
    openKeep() &&
    Math.abs(hero.x - archX(0)) < 0.54 &&
    !befriended(5)
  )
    travel(5)
}
// A companion light leads to the fork before pointing up at a fruit on
// the far side of a switchback. The player can always choose either wing.
function objective() {
  if (befriended(5)) return null
  let i = area
  if (!befriended(0) && area === 0) i = 0
  else if (openKeep() && !onRoof()) return { x: archX(0), y: 1, portal: true }
  else if (befriended(i)) {
    const possible = [0, 1, 2, 3, 4].filter((k) => !befriended(k) && (hasWings() || k < 3))
    const dx = (k) => {
      const delta = world.dens[k].x - hero.x
      return Math.abs(delta) - (area === 0 && hero.face * delta > 0 ? 26 : 0)
    }
    i = possible.sort((a, b) => dx(a) - dx(b))[0]
  }
  if (i === undefined) return null
  const d = world.dens[i],
    fruit = world.harvest[i]
  if (collected(i) || !state.visited.includes(i)) return { ...d, y: d.y + 1, creature: true }
  if (fruit.fork) {
    const here = hero.floor || world.floors[state.at]
    const step = fruit.route.indexOf(here)
    if (step >= 0) {
      const next = fruit.route[step + 1]
      return next && next !== fruit.floor ? { x: next.x, y: next.y + 0.6, area: i, branch: true } : fruit
    }
    if (fruit.down && hero.y < fruit.fork.y - 1) return fruit
    const x = fruit.fork.x
    if ((x - hero.x) * d.dir > 2.6) return { x, y: fruit.fork.y + 1, area: i, fork: true }
    const next = fruit.route[0]
    return { x: next.x, y: next.y + 0.52, area: i, branch: true }
  }
  return fruit
}
function simulate(axis, held) {
  const dt = tickSize
  clock += dt
  if (state.started && !befriended(5)) state.time += dt
  if (lost > 0) {
    lost -= dt
    if (lost <= 0) {
      restore()
      resetCamera()
      burst(hero.x, hero.y + 0.5, '#98fff4', 17)
    }
    return
  }
  movePlayer(hero, level.floors, axis, held, hasWings(), stepSound)
  hero.x = clamp(hero.x, level.left, level.right)
  const hit = danger(level, hero, clock)
  if (hit) return vanish(hit)
  const f = hero.floor
  if (f) {
    area = f.area
    groundTime += dt
    const safe =
      !['thorns', 'maw', 'swing'].includes(f.kind) ||
      Math.abs(hero.x - f.x) > (f.kind === 'swing' ? 5 : f.kind === 'maw' ? 3.6 : 2.25)
    if (safe && groundTime >= 0.042) remember(f, hero.x)
    if (f.kind === 'haven' && !state.visited.includes(area)) {
      state.visited.push(area)
      saveRun()
      notify('Arch awakened  ·  Return here from the map', 2.6)
      tone(650, 0.5)
    }
    if (f.kind === 'fork' && !collected(area) && clock > promptUntil) {
      notify(
        world.harvest[area].down
          ? 'Look below the bridge for fruit'
          : 'Turn back and climb the flowering branches',
        3,
      )
      promptUntil = clock + 7
    }
  } else groundTime = 0
  interact()
  if (clock - lastSaved > 4 && state.started) {
    lastSaved = clock
    saveRun()
  }
  if (clock - wonAt > 1.45 && wonAt > -Infinity) {
    wonAt = -Infinity
    openPanel('won')
  }
}
