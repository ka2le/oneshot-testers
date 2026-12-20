// Headless playthrough: plan input on copies, then apply it using simulate.
const fs = require('node:fs'),
  vm = require('node:vm'),
  path = require('node:path')
const assert = require('node:assert/strict')
const scripts = [
  'bloomtrail/bestiary',
  'bloomtrail/world',
  'bloomfall/kingdom',
  'bloomfall/motion',
  'bloomfall/game',
]
const code = scripts.map((name) =>
  fs.readFileSync(path.resolve(__dirname, '../games/' + name + '.js'), 'utf8'),
)
let saved, panel, moves, obstacles
const noop = () => {}
const stubs = {
  localStorage: { getItem: () => saved, setItem: (_, a) => (saved = a) },
  clearInput: noop,
  resetCamera: noop,
  burst: noop,
  tone: noop,
  chime: noop,
  openPanel: (name) => (panel = name),
  notify: noop,
}
const factory = vm.compileFunction(
  code.join('\n') +
    '\nreturn { get hero(){return hero}, get level(){return level}, get clock(){return clock}, get lost(){return lost}, world,state,objective,simulate,travel,hasWings,openKeep,onRoof,pressJump,danger,movePlayer,tickSize,clamp,saveRun }',
  Object.keys(stubs),
)
let game
function tick(axis, held, press = false) {
  if (press) game.pressJump(game.hero)
  game.simulate(axis, held)
  assert.equal(game.lost, 0)
  const o = game.objective()
  if (o) assert.ok(Number.isFinite(o.x) && Number.isFinite(o.y))
}
function go(i) {
  assert.ok(game.state.visited.includes(i))
  game.travel(i)
  assert.equal(game.hero.floor.area, i)
}
function walk(x) {
  for (let i = 0; i < 200; i++) {
    if (Math.abs(x - game.hero.x) < 0.04 && Math.abs(game.hero.vx) < 0.06) return
    tick(game.clamp((x - game.hero.x) * 2, -1, 1), false)
  }
  throw Error('walk failed ' + game.hero.x + ' ' + x)
}
// Use a copy of the character and trap timers for lookahead. No scripts
// change the hero directly. Each successful plan is replayed with real ticks.
function plan(target, dir, lead, hold, second, wait, offset = 1.35) {
  const p = { ...game.hero }
  const level = { ...game.level, traps: game.level.traps.map((t) => ({ ...t })) }
  const f = p.floor
  const crossing = target === f
  const aim = target.x + (crossing ? 1 : -1) * dir * (target.w / 2 - Math.min(target.w / 2, offset))
  const trigger = crossing ? f.x - dir * lead : f.x + dir * (f.w / 2 - lead)
  const commands = []
  let t = game.clock,
    age = -1,
    land = 0
  for (let n = 0; n < wait + 285; n++) {
    const axis = n < wait ? 0 : age < 0 && !crossing ? dir : game.clamp((aim - p.x) * 2, -1, 1)
    if (age < 0 && dir * (p.x - trigger) >= 0 && n >= wait) age = 0
    const press = hold > 0 && (age === 0 || age === second)
    const held = age >= 0 && age < hold && age !== second - 1
    if (press) game.pressJump(p)
    game.movePlayer(p, level.floors, axis, held, game.hasWings(), noop)
    t += game.tickSize
    commands.push([axis, held, press])
    if (game.danger(level, p, t)) return null
    if (p.floor === target && Math.abs(p.x - aim) < 0.08 && (!crossing || dir * (p.x - f.x) > 0)) {
      if (++land >= 8) return commands
    } else land = 0
    if (age >= 0) age++
    if (p.y < Math.min(f.y, target.y) - 3) return null
  }
}
function perform(t, cmds) {
  if (!cmds)
    throw Error(
      'No plan to ' +
        t.kind +
        ' #' +
        t.id +
        ' from ' +
        game.hero.floor.kind +
        ' #' +
        game.hero.floor.id +
        ' at x' +
        game.hero.x +
        ' y' +
        game.hero.y,
    )
  for (const args of cmds) tick(...args)
  assert.equal(game.hero.floor, t)
  moves++
}
function nextFloor(t) {
  const f = game.hero.floor,
    dir = Math.sign(t.x - f.x)
  if (['maw', 'thorns', 'swing'].includes(f.kind) && dir * (game.hero.x - f.x) < 0) {
    let c
    for (let w = 0; !c && w <= 480; w += 10) {
      c = plan(f, dir, 3.55, f.kind === 'thorns' ? 32 : 0, 1e3, w)
      if (f.kind !== 'swing') break
    }
    perform(f, c)
    obstacles++
  }
  for (const lead of [0.55, 0.12, 1.05, -0.16, 1.84])
    for (const hold of [120, 26, 17, 10, 5, 34]) {
      const cmds = plan(t, dir, lead, hold, 1e3, 0)
      if (cmds) return perform(t, cmds)
    }
  if (game.hasWings())
    for (const lead of [0.55, 0.1, 1.1])
      for (const second of [50, 62, 38, 72]) {
        const cmds = plan(t, dir, lead, 200, second, 0)
        if (cmds) return perform(t, cmds)
      }
  perform(t, null)
}
function road(f) {
  const from = game.hero.floor
  const dir = Math.sign(f.x - from.x)
  for (const t of game.world.road
    .filter((o) => (o.area === 5) === game.onRoof())
    .filter((o) => !o.thin && dir * (o.x - from.x) > 0 && dir * (o.x - f.x) <= 0)
    .sort((a, b) => dir * (a.x - b.x)))
    nextFloor(t)
  assert.equal(game.hero.floor, f)
}
function harvest(i) {
  const fruit = game.world.harvest[i]
  const d = game.world.dens[i]
  road(d.floor)
  assert.ok(game.state.visited.includes(i))
  if (!i) road(fruit.floor)
  else {
    road(fruit.fork)
    for (const f of fruit.route) nextFloor(f)
  }
  walk(fruit.x)
  assert.ok(game.state.picked.includes(i))
  assert.ok(!game.state.friends.includes(i))
  assert.ok(game.objective().creature)
  // Return over the road on the final stage; its fast travel arch is on the far side.
  if (i === 5 || process.argv.includes('--backtrack') || !i) {
    if (i) {
      const branches = fruit.route.slice(0, -1)
      for (const f of branches.reverse()) nextFloor(f)
      nextFloor(fruit.fork)
    }
    road(d.floor)
  } else go(i)
  walk(d.x)
  assert.equal(game.state.friends.length, i + 1)
  assert.ok(game.state.friends.includes(i))
  assert.equal(game.hasWings(), i >= 2)
  assert.equal(game.openKeep(), i >= 4)
  assert.equal(game.state.visited.includes(5), i >= 4)
  assert.deepEqual(JSON.parse(saved).friends, game.state.friends)
  if (process.argv.includes('--verbose'))
    console.log(i, d.type, game.state.time.toFixed(2), game.state.friends)
}
function run(seed) {
  saved = JSON.stringify({ seed, picked: [], friends: [], visited: [0], started: true })
  panel = null
  obstacles = moves = 0
  game = factory(...Object.values(stubs))
  game.travel(5)
  assert.ok(!game.onRoof())
  harvest(0)
  harvest(1)
  go(0)
  harvest(2)
  go(1)
  harvest(3)
  go(2)
  harvest(4)
  go(0)
  for (let k = 0; k < 60 && !game.onRoof(); k++) tick(-1, false)
  assert.ok(game.onRoof())
  harvest(5)
  assert.equal(game.objective(), null)
  const duration = game.state.time
  for (let k = 0; k < 185; k++) tick(0, false)
  assert.equal(panel, 'won')
  assert.equal(duration, game.state.time)
  game.saveRun()
  game = factory(...Object.values(stubs))
  assert.ok(game.onRoof())
  assert.ok(game.level.tamed)
  assert.equal(game.state.friends.length, 6)
  console.log({ seed, moves, obstacles, duration: duration.toFixed(2), won: panel })
}
const seeds = process.argv
  .slice(2)
  .filter((s) => !s.startsWith('--'))
  .map(Number)
for (const seed of seeds.length ? seeds : [1]) run(seed)
