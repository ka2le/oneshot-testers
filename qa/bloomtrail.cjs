// Run with node qa/bloomtrail.cjs. Use the classic game scripts without WebGL.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

let now = 1000000
const saves = new Map()
const noop = () => {}
const context = vm.createContext({
  assert,
  console,
  Math,
  Date: { now: () => now },
  advanceDay: () => {
    now += 86400000
  },
  localStorage: {
    getItem: (key) => saves.get(key) ?? null,
    setItem: (key, value) => saves.set(key, value),
  },
  musicTime: 0,
  music: noop,
  tone: noop,
  chime: noop,
  flash: noop,
  notify: noop,
  label: noop,
  centerCamera: noop,
})
for (const name of ['bestiary', 'world', 'island', 'game']) {
  const filename = path.join(__dirname, '../games/bloomtrail', name + '.js')
  vm.runInContext(fs.readFileSync(filename, 'utf8'), context, { filename })
}

function simulation() {
  // Only keep the nine chunks around the current short walk. Use the real
  // obstacles and interactions, including automatic pickup during tick().
  function stream() {
    const x = Math.floor(hero.x / SIDE),
      z = Math.floor(hero.z / SIDE)
    for (const [id, c] of chunks) {
      if (Math.abs(c.i - x) > 1 || Math.abs(c.j - z) > 1) chunks.delete(id)
    }
    nearby = []
    solids = []
    for (const p of island.props) obstacle(p, solids)
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = z - 1; j <= z + 1; j++) {
        const id = keyOf(i, j)
        if (!chunks.has(id)) chunks.set(id, generate(i, j))
        const area = chunks.get(id)
        nearby.push(...area.items)
        for (const p of area.props) obstacle(p, solids)
      }
  }
  Object.assign(globalThis, {
    stream,
    populate() {
      chunks.clear()
      stream()
    },
    addFriend(key, p) {
      followers.push({ key, x: p.x, z: p.z })
    },
  })

  function walk(p) {
    stream()
    go(p)
    for (let n = 0; hero.route.length && n < 180; n++) tick(1 / 24)
    assert.ok(
      dist(hero, p) < 0.6,
      'Seed ' + seed + ' stuck at ' + [hero.x, hero.z] + ' walking to ' + [p.x, p.z],
    )
  }
  function leaveLanding(direction) {
    recall(origin)
    for (const radius of [8, 18, 26]) walk(offset(origin, island.dir, radius))
    const steps = Math.ceil(Math.abs(direction - island.dir) / 0.36)
    for (let n = 1; n <= steps; n++) {
      walk(offset(origin, island.dir + ((direction - island.dir) * n) / steps, 26))
    }
  }
  function road(p, axis) {
    const from = hero[axis],
      to = p[axis],
      steps = Math.ceil(Math.abs(to - from) / 10)
    for (let n = 1; n < steps; n++) {
      const d = from + ((to - from) * n) / steps
      const bend = -3.1 * sin(d * (axis === 'x' ? 0.103 : 0.088)) * sin((d * Math.PI) / SPAN)
      walk(axis === 'x' ? point(d, bend) : point(p.x + bend, d))
    }
    walk(p)
  }
  function progression(value) {
    state = { ...newState(), seed: value }
    start()
    const pond = point(24, 143)
    assert.equal(gate(surface(treasures[2])), 1)
    assert.equal(gate(surface(treasures[3])), 2)
    assert.equal(gate(surface(pond)), 3)
    const initial = speed()
    walk(treasures[0])
    assert.ok(has(0) && speed() > initial)
    leaveLanding(0)
    road(treasures[1], 'x')
    assert.ok(has(1))
    assert.equal(gate(surface(treasures[2])), 0)
    leaveLanding(-Math.PI / 2)
    road(treasures[2], 'z')
    assert.ok(has(2))
    assert.equal(gate(surface(treasures[3])), 0)
    assert.equal(gate(surface(pond)), 3)
    leaveLanding(0)
    road(homeOf(3), 'x')
    road(treasures[3], 'z')
    assert.ok(has(3))
    assert.equal(gate(surface(pond)), 0)
    const beforeBell = speed()
    leaveLanding(-Math.PI)
    road(treasures[4], 'x')
    assert.ok(has(4) && speed() > beforeBell)
    const beforeFeather = speed()
    leaveLanding(Math.PI / 2)
    road(homeOf(5), 'z')
    walk(point(12, 136))
    walk(pond)
    walk(treasures[5])
    assert.ok(has(5) && speed() > beforeFeather)
    assert.equal(state.gear.length, equipment.length)
    assert.equal(state.regions.length, biomes.length)
  }

  // Visit specific generated sites directly for collection checks. Movement
  // and access to all six regions are tested separately above.
  function visit(site) {
    Object.assign(hero, point(site.x, site.z))
    stream()
    const item = nearby.find((p) => p.x === site.x && p.z === site.z)
    assert.ok(item && canReach(item) && clear(item), 'Invalid site ' + JSON.stringify(site))
    return item
  }
  function collection() {
    state.bag = {}
    state.picked = {}
    const animals = sanctuaries.filter((p) => p.kind === 'animal')
    const harvest = sanctuaries.filter((p) => p.kind === 'fruit')
    assert.equal(new Set(animals.map((p) => p.key)).size, 40)
    let foreign = 0
    for (const animal of animals) {
      advanceDay()
      const p = visit(animal),
        id = diet(p.key),
        gold = p.v === 3
      assert.equal(surface(p).bio, species[p.type].bio)
      assert.equal(id >= fruits.length, gold)
      if (gold) assert.equal(id, foodKey(p.type, true))
      const fruit = harvest.find((q) => q.key === id)
      assert.ok(fruit && fruit.gold === gold)
      assert.equal(surface(fruit).bio, fruits[fruit.type].bio)
      if (surface(fruit).bio !== surface(p).bio) foreign++
      if (dist(p, origin) < 10) assert.ok(harvest.some((q) => q.key === id && dist(p, q) < 4))

      // Offer ordinary fruit to a golden animal, or a different fruit to a regular one.
      const wrong = gold ? p.type : (id + 1) % fruits.length
      state.bag[wrong] = 1
      interact(p)
      assert.ok(!befriended(p.key))
      assert.equal(state.bag[wrong], 1)
      state.bag[wrong] = 0
      assert.equal(state.target.kind, 'fruit')
      assert.equal(state.target.key, p.key)
      const f = visit(fruit)
      interact(f)
      interact(f)
      assert.equal(state.bag[id], 1)
      assert.equal(state.target.kind, 'animal')
      assert.equal(dist(state.target, p), 0)
      interact(visit(p))
      assert.ok(befriended(p.key))
      assert.equal(state.bag[id], 0)
      assert.equal(state.target, null)
      // Retrying even with another fruit must neither add a copy nor eat it.
      state.bag[id] = 1
      interact(p)
      assert.equal(state.bag[id], 1)
      state.bag[id] = 0
    }
    assert.ok(foreign > 0 && foreign < animals.length / 2)
    save()
    state = load()
    start()
    assert.equal(state.friends.length, 40)
    assert.equal(new Set(followers.map((f) => f.key)).size, 40)
  }

  function wildGold() {
    // Find a random spawn well beyond the guaranteed starting neighbourhood.
    let gold
    for (let i = 30; i < 330 && !gold; i++) {
      const spawn = population(i, -37).find((p) => p.kind === 'animal' && p.v === 3)
      if (spawn) gold = visit(spawn)
    }
    assert.ok(gold)
    state.bag = {}
    state.picked = {}
    interact(visit(gold))
    const fruit = state.target
    const picked = visit(fruit)
    assert.ok(picked.gold && picked.key === diet(gold.key))
    assert.ok(!nearby.some((p) => p.id === gold.id))
    interact(picked)
    state = load()
    start()
    assert.ok(!available(visit(fruit)))
    assert.equal(dist(state.target, gold), 0)
    const returned = visit(gold)
    assert.deepEqual(returned, gold)
    assert.ok(available(returned))
    interact(returned)
    assert.ok(befriended(gold.key))
    assert.ok(!available(visit(sanctuaries.find((p) => p.kind === 'animal' && p.key === gold.key))))
    advanceDay()
    assert.ok(available(visit(fruit)))
    save()
    assert.equal(Object.keys(state.picked).length, 0)
  }

  function pacing() {
    const local = population(0, 0)
    const onIsland = local.filter((p) => p.kind !== 'gear' && dist(p, origin) < 20)
    assert.equal(onIsland.length, 2)
    assert.ok(onIsland.every((p) => p.key === 0))
    const fruit = local.filter((p) => p.kind === 'fruit')
    assert.equal(fruit.length, 2)
    const peach = fruit.find((p) => p.key === 5)
    const hare = local.find((p) => p.key === animalKey(5, 0))
    assert.ok(dist(origin, peach) > 45 && dist(hare, peach) > 25)
    assert.ok(dist(hare, offset(origin, bridgeDir, 26)) < 5)
    const early = new Set()
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const area = population(i, j)
        const harvest = area.filter((p) => p.kind === 'fruit')
        assert.ok(harvest.length <= 4)
        for (const p of area.filter((p) => p.kind === 'animal')) {
          const d = dist(p, origin)
          if (d < 80) assert.ok(p.type === 0 || p.type === 5 || i || j)
          if (d < 164 && !gate(surface(p))) early.add(p.key)
          assert.ok(!p.v || d > [0, 165, 290, 470][p.v])
          if (d < 164 && d > 30) assert.ok(harvest.every((q) => q.key !== diet(p.key) || dist(p, q) > 25))
        }
      }
    // A sixth follower needs either a new traversal ability or a longer trip.
    assert.ok(early.size <= 5, [...early])
    assert.equal(populations.size, 24)
    assert.deepEqual(population(0, 0), local)
  }

  function frequency() {
    const coats = [0, 0, 0, 0]
    let fruit = 0
    for (let i = 20; i < 52; i++)
      for (let j = 20; j < 52; j++)
        for (const p of population(i, j)) {
          if (p.kind === 'animal') coats[p.v]++
          else if (p.kind === 'fruit') fruit++
        }
    const total = coats.reduce((a, b) => a + b, 0)
    assert.ok(coats[0] / total > 0.8 && coats[1] > coats[2] * 2 && coats[2] > coats[3] * 2 && coats[3] > 0)
    assert.ok(fruit > 1024 && fruit < 3072)
    console.log('1,024 outer regions:', coats, 'common to golden,', fruit, 'fruits')
  }

  function migrate() {
    const old = {
      ...newState(),
      seed: 493,
      friends: [0],
      gear: [0, 1],
      bag: { 5: 1 },
      seen: { 0: point(3.49, 1.08), 20: point(-3.44, 2.07), 3: point(40, 8) },
      target: { ...point(1.42, -3.55), key: 3, kind: 'fruit' },
    }
    delete old.oldSightings
    localStorage.setItem(SAVE, JSON.stringify(old))
    state = load()
    start()
    assert.ok(state.bag[5] && befriended(0) && has(1))
    assert.equal(visit(state.seen[20]).key, 20)
    assert.equal(visit(state.seen[3]).key, 3)
    assert.equal(visit(state.target).key, diet(3))
    state = load()
    start()
    assert.equal(visit(state.seen[3]).key, 3)
  }

  const seeds = [0, 1, 13, 793, 10877, 132091, 330012, 37150112, 2001000999, 2147483646]
  for (const value of seeds) {
    state = { ...newState(), seed: value }
    start()
    pacing()
    progression(value)
    collection()
  }
  progression(509)
  wildGold()
  frequency()
  migrate()
  console.log(
    'Bloomtrail passed • 11 seeds, all gear routes, 40 coats, fruit diets, gold re-encounters and saves',
  )
}
vm.runInContext('(' + simulation.toString() + ')()', context, { filename: __filename })
