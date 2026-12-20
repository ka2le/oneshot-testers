// Run with node qa/bloomfall.cjs [--sweep]. Use the actual game ticks and generated
// geometry without a canvas, a render loop, or wall-clock timing.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const scripts = ['bloomtrail/bestiary', 'bloomtrail/world', 'bloomfall/kingdom', 'bloomfall/motion']
const code = scripts.map((name) =>
  fs.readFileSync(path.resolve(__dirname, '../games/' + name + '.js'), 'utf8'),
)
const api = 'place, pressJump, movePlayer, kingdom, danger, tickSize, runSpeed'
const { place, pressJump, movePlayer, kingdom, danger, tickSize, runSpeed } = vm.compileFunction(
  code.join('\n') + '\nreturn { ' + api + ' }',
)()
const noop = () => {}

function controls() {
  const f = kingdom(1).home
  const tick = (p, dir = 0, held = true, double = false) => movePlayer(p, [f], dir, held, double, noop)
  const height = (held) => {
    const p = place(f)
    pressJump(p)
    do tick(p, 0, held)
    while (p.vy > 0)
    return p.y
  }
  assert.ok(height(true) > 2.8 && height(false) < 1.5, 'hold for a full jump, tap for a hop')
  const p = place(f)
  pressJump(p)
  for (let i = 0; i < 12; i++) tick(p, 1)
  assert.equal(p.vx, runSpeed)
  for (let i = 0; i < 6; i++) tick(p, -1)
  assert.ok(!p.floor && p.vx < 0, 'reverse in midair in 50 ms')
  while (p.vy > 0 || p.y > 0.7) tick(p)
  pressJump(p)
  for (let i = 0; i < 12; i++) tick(p, 0, true, true)
  assert.ok(p.vy > 0 && p.extra, 'jump buffered before landing preserves the air jump')
  pressJump(p)
  tick(p, 0, true, true)
  assert.ok(!p.extra)
  for (let i = 0; i < 20; i++) tick(p, 0, true, true)
  const v = p.vy
  pressJump(p)
  tick(p, 0, true, true)
  assert.ok(p.vy < v, 'no triple jump')

  for (const dir of [-1, 1]) {
    const lip = dir === 1 ? f.l : f.r
    for (const delay of [9, 17]) {
      const p = place(f, lip)
      do tick(p, -dir)
      while (p.floor)
      for (let i = 0; i < delay; i++) tick(p, -dir)
      assert.equal(p.floor, null)
      pressJump(p)
      tick(p, -dir)
      assert.equal(p.vy > 0, delay === 9, 'coyote grace expires after leaving an edge')
    }
    const hanging = () => {
      const p = { ...place(f, lip - dir * 0.45), floor: null, y: -0.85, vy: -5, grace: 0 }
      tick(p, dir)
      assert.equal(p.mantle?.f, f)
      return p
    }
    const caught = hanging()
    for (let i = 0; i < 20; i++) tick(caught)
    assert.equal(caught.floor, f)
    assert.ok((caught.x - lip) * dir > 0)
    const release = hanging()
    tick(release, -dir)
    assert.ok(!release.mantle && release.vx * dir < 0)
  }
}

function layer(world, crown) {
  const same = (o) => (o.area === 5) === crown
  return {
    floors: world.floors.filter(same),
    traps: world.traps.filter(same),
    pools: world.pools.filter(same),
  }
}

// Each trial starts near takeoff, including a late toe jump. Brake over
// the safe part of the target instead of requiring a frame-perfect landing.
function reaches(world, from, to, second, hold = 120, lead = 0.6) {
  const dir = Math.sign(to.x - from.x)
  const p = place(from, from.x + dir * (from.w / 2 - lead))
  const aim = to.x - dir * (to.w / 2 - 1.25)
  p.vx = dir * runSpeed
  if (hold === 0) p.drop = true
  else pressJump(p)
  for (let i = 0; i < 196; i++) {
    if (second && i === second) pressJump(p)
    const axis = Math.min(1, Math.max(-1, (aim - p.x) * 2))
    movePlayer(p, world.floors, axis, i < hold, !!second, noop)
    if (danger(world, p, tickSize * i)) return false
    if (p.floor) return p.floor === to
  }
  return false
}

function crosses(world, trap, dir, wait) {
  const f = world.floors.find((f) => f.x === trap.x)
  const p = place(f, f.x - dir * (f.w / 2 - 0.8))
  p.vx = dir * runSpeed
  delete trap.woke
  for (let i = 0; i < 190; i++) {
    if (!i && trap.kind === 'thorns') pressJump(p)
    movePlayer(p, world.floors, dir, true, false, noop)
    if (danger(world, p, wait + i * tickSize)) return false
    if (p.floor === f && (p.x - f.x) * dir > f.w / 2 - 1.2) return true
  }
  return false
}

function route(seed, map) {
  for (const crown of [false, true]) {
    const world = layer(map, crown)
    function check(a, b) {
      const double = Math.max(a.area, b.area) >= 3
      const local = {
        ...world,
        floors: world.floors.filter((f) => f.r > Math.min(a.l, b.l) - 1 && f.l < Math.max(a.r, b.r) + 1),
      }
      // Shorter holds slip under one-way branches. Dropping through a
      // turn in a descending stair avoids catching the same branch again.
      const holds = a.thin && a.y > b.y ? [0, 120, 6, 10, 16, 24, 33] : [120, 6, 10, 16, 24, 33]
      const single = [0.6, 0.07, 1.3, -0.22].some((lead) =>
        holds.some((hold) => reaches(local, a, b, 0, hold, lead)),
      )
      if (b.kind === 'gate' && a.kind === 'fork') assert.ok(!single, 'gate needs the unlocked air jump')
      const ok = single || (double && reaches(local, a, b, 51))
      assert.ok(ok, 'seed ' + seed + ' jump ' + a.id + ' (' + a.kind + ') to ' + b.id + ' (' + b.kind + ')')
    }
    function chain(list) {
      for (let i = 1; i < list.length; i++) {
        check(list[i - 1], list[i])
        check(list[i], list[i - 1])
      }
    }
    chain(map.road.filter((f) => (f.area === 5) === crown).sort((a, b) => a.x - b.x))
    for (const room of map.chambers.filter((r) => (r.area === 5) === crown)) {
      const ways = [
        [room.start, room.entrance],
        [room.end, room.far],
      ]
      if (room.midway.length) ways.push([room.midway[0], room.midway.slice(1)])
      for (const [exit, steps] of ways) {
        const bottom = steps.at(-1)
        const base = world.floors.find((f) => f.kind === 'cellar' && bottom.x >= f.l && bottom.x <= f.r)
        assert.ok(base, 'continuous floor at foot of shaft ' + bottom.id)
        assert.ok(Math.abs(bottom.y - base.y) < 2.66, 'lowest stair in jumping range')
        const p = place(base, bottom.x)
        const floors = world.floors.filter((f) => f.r >= bottom.x - 1 && f.l <= bottom.x + 1)
        pressJump(p)
        for (let i = 0; i < 160; i++) {
          movePlayer(p, floors, 0, true, false, noop)
          if (p.floor) break
        }
        assert.equal(p.floor?.id, bottom.id, 'first step in shaft on seed ' + seed)
        if (room.orchard && map.harvest[room.area].down && steps === room.far) continue
        for (let i = steps.length - 1; i > 0; i--) check(steps[i], steps[i - 1])
        if (exit !== map.home) check(steps[0], exit)
      }
    }
    for (const { fork, floor, area, type, route } of map.harvest) {
      if ((area === 5) !== crown) continue
      assert.equal(type, map.dens[area].type)
      assert.equal(danger(world, place(floor), 0), null, 'fruit safety on seed ' + seed)
      if (fork) chain([fork, ...route])
    }
    for (const pool of world.pools) assert.equal(danger(world, pool, 0), pool.lava ? 'lava' : 'water')
    for (const trap of world.traps) {
      // Standing still during the active part of each trap must hurt.
      delete trap.woke
      if (trap.kind === 'maw') assert.equal(danger(world, trap, 0), null)
      const bottom = (2 * Math.PI - trap.phase) / trap.speed
      assert.equal(danger(world, trap, trap.kind === 'swing' ? bottom : 1), trap.kind)
      for (const dir of [-1, 1]) {
        const waits =
          trap.kind === 'swing' ? Array.from({ length: 16 }, (_, i) => (i * Math.PI) / (8 * trap.speed)) : [0]
        assert.ok(
          waits.some((t) => crosses(world, trap, dir, t)),
          'seed ' + seed + ' ' + trap.kind + ' dir ' + dir,
        )
      }
    }
  }
}

controls()
assert.deepEqual(kingdom(51), kingdom(51))
assert.notDeepEqual(kingdom(51).floors, kingdom(52).floors)
const seeds = new Set([
  0, 1, 2, 3, 5, 6, 7, 9, 17, 19, 27, 38, 49, 51, 62, 64, 74, 106, 238, 262, 647, 380607653, 2147483647,
])
if (process.argv.includes('--sweep')) for (let i = 0; i < 256; i++) seeds.add(Math.imul(i, 0x9e3779b9) >>> 1)
for (const seed of seeds) route(seed, kingdom(seed))
console.log(
  'Movement, generated routes, hazard crossings and fruit sites passed across',
  seeds.size,
  'seeds.',
)
