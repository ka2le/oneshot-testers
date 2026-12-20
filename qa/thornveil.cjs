// Exercise the real world and combat systems with approximate thumb movements.
// Run from source with node qa/thornveil.cjs.
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict')
const files = ['world', 'motion', 'battle']
  .map((f) => fs.readFileSync(path.resolve(__dirname, '../games/thornveil/' + f + '.js'), 'utf8'))
  .join('\n')
const api = new Function(
  files +
    '\n return {glades,ground,center,width,constrain,clearLine,tick,createRun,distance,turn,clamp,randomSequence,trail,spawn,obstacles,moveEnemy,callPack,stickMotion};',
)()
const {
  glades,
  ground,
  center,
  width,
  constrain,
  clearLine,
  tick,
  createRun,
  distance,
  turn,
  clamp,
  randomSequence,
  trail,
  spawn,
  obstacles,
  moveEnemy,
  callPack,
  stickMotion,
} = api

// Repeat a swipe, a straight run, and a stop with very different frame times.
// The staff should fire on its own without changing the walking direction.
function motion(fps) {
  Math.random = randomSequence(7)
  let casts = 0
  const run = createRun(0, (e) => {
    if (e === 'cast') casts++
  })
  const { p } = run
  const { yaw, pitch } = p
  const input = { touch: true, forward: 1, right: 0, pan: 0, tilt: 0, idle: 2 }
  const steps = Math.ceil(90 / fps),
    dt = 1 / (fps * steps)
  function advance(frames) {
    for (let i = 0; i < frames * steps; i++) tick(run, dt, input)
  }
  advance(fps)
  assert.ok(casts > 0)
  assert.equal(p.yaw, yaw)
  assert.equal(p.pitch, pitch)
  const stop = { x: p.x, s: p.s }
  input.forward = 0
  advance(fps / 4)
  assert.ok(distance(stop, p) < 0.185)
  const end = { x: p.x, s: p.s }
  for (let i = 0; i < fps / 2; i++) {
    input.pan += 1.38 / (fps / 2)
    input.tilt += 0.3 / (fps / 2)
    advance(1)
  }
  advance(fps / 2)
  assert.ok(Math.abs(turn(p.yaw - yaw) - 1.38) < 0.0001)
  assert.ok(Math.abs(p.pitch - pitch - 0.3) < 0.0001)
  assert.equal(distance(end, p), 0)
  return end
}
const baseline = motion(60)
for (const hz of [20, 30, 40, 90, 120, 144]) assert.ok(distance(baseline, motion(hz)) < 0.025)
const stick = { x: 100, y: 160, radius: 50 }
stickMotion(stick, 103, 158)
assert.equal(Math.hypot(stick.dx, stick.dy), 0)
stickMotion(stick, 100, 45)
assert.equal(stick.dy, -1)
stickMotion(stick, 100, 145)
assert.equal(stick.dy, 1)
console.log('Analog stick, swipe, release, firing and movement at 20–144 Hz passed')

function navigate(run, dodge) {
  const { g, p } = run
  const dt = 1 / 60
  let target = null,
    wantedX = 0,
    wantedS = 0,
    yaw = 0,
    pitch = 0,
    side = 1,
    nextStrafe = 0
  for (let n = 0; n < 60 * 120 && !run.ended; n++) {
    if (n % 22 === 0) {
      const score = (e) =>
        Math.abs(turn(Math.atan2(e.x - p.x, e.s - p.s) - p.yaw)) * 6 +
        distance(e, p) * 0.2 +
        (e === target ? -6 : 0)
      target = run.creatures
        .filter((e) => clearLine(p, e) && distance(e, p) < 28)
        .sort((a, b) => score(a) - score(b))[0]
      const s = target?.s ?? Math.min(g.end + 2, p.s + 7),
        x = target?.x ?? trail(s)
      const d = Math.hypot(s - p.s, x - p.x)
      yaw = Math.atan2(x - p.x, s - p.s) + (target ? (Math.random() - 0.5) * 0.24 : 0)
      pitch = (target ? Math.atan2(target.y - p.y, d) : -0.075) + (Math.random() - 0.5) * 0.23
      if (!target || d > 14) {
        const front = Math.min(g.end + 2, p.s + 3)
        let next = trail(front)
        if (run.cleared || front > g.end - 2) next = center(g.end)
        else
          for (const o of obstacles) {
            if (o.s < p.s - 1 || o.s > front + 1 || Math.abs(o.x - next) > o.r + 0.88) continue
            next = o.x + Math.sign(next - o.x) * (o.r + 1.25)
          }
        wantedX = next - p.x
        wantedS = front - p.s
      } else if (dodge) {
        if (nextStrafe <= run.time) {
          side *= -1
          nextStrafe = run.time + 0.8 + Math.random() * 0.8
        }
        wantedX = side * Math.cos(p.yaw)
        wantedS = -side * Math.sin(p.yaw)
      } else wantedX = wantedS = 0
    }
    if (!target || run.locked !== target) {
      p.yaw += clamp(turn(yaw - p.yaw), -dt, dt)
      p.pitch += clamp(pitch - p.pitch, -dt * 0.6, dt * 0.6)
    }
    const norm = Math.hypot(wantedX, wantedS) || 1
    const right = (wantedX * Math.cos(p.yaw) - wantedS * Math.sin(p.yaw)) / norm
    const forward = (wantedS * Math.cos(p.yaw) + wantedX * Math.sin(p.yaw)) / norm
    tick(run, dt, { forward, right, aiming: true, touch: true, idle: 0.2 })
    assert.ok(Number.isFinite(p.y) && p.hp >= 0 && p.hp <= 100)
  }
  return run.ended
}

for (const g of glades) {
  let clears = 0
  for (let i = 0; i < 8; i++) {
    Math.random = randomSequence(55 + i)
    const run = createRun(g.i, () => {})
    const ended = navigate(run, true)
    assert.ok(ended, 'Path blocked at ' + g.name + ' seed ' + i)
    if (ended === 'death') continue
    assert.equal(ended, g.i === 4 ? 'victory' : 'next')
    assert.equal(run.kills, [6, 10, 14, 17, 11][g.i])
    assert.equal(run.creatures.length, 0)
    assert.ok(run.cleared)
    clears++
  }
  assert.ok(clears > 0)
  console.log(g.name, clears, '/ 8 clears')
}
// Contact with a wall cannot make an enemy fire ahead of a stationary player.
for (const g of glades) {
  const run = createRun(g.i, () => {}),
    p = run.p
  p.s = g.start + 8
  p.x = center(p.s) + width(p.s) - 0.44
  p.yaw = 0
  p.pitch = 1.2 // Keep the aim assist from turning the test player.
  for (let i = 0; i < 40; i++) tick(run, 1 / 60, { right: 1, forward: 0, touch: true, aiming: true, idle: 0 })
  assert.ok(Math.abs(p.dx) < 1e-5)
}
// Reposition enemies around obstacles on both sides of each pass.
let tries = 0
for (const g of glades)
  for (let i = 0; i < 10; i++) {
    Math.random = randomSequence(766 + i)
    const shots = new Set()
    const run = createRun(g.i, (event, e) => {
      if (event === 'attack' || event === 'dash') shots.add(e)
    })
    const p = run.p
    while (run.next < g.packs.length) callPack(run)
    p.s = g.start + 1 + Math.random() * (g.length - 3)
    p.x = center(p.s) + (width(p.s) - 0.5) * (i % 2 === 0 ? 1 : -1)
    constrain(p, 0.44, g.start + 0.48, g.end - 0.93)
    p.y = ground(p.x, p.s) + 1.61
    run.furthest = g.length - 1
    const group = run.creatures
    for (const e of group) {
      run.creatures = [e]
      run.time = 0
      for (let frame = 0; frame < 540 && !shots.has(e); frame++) {
        run.time += 0.05
        moveEnemy(run, e, 0.05)
      }
      assert.ok(shots.has(e), 'Could not reach player in ' + g.name + ' / ' + e.kind)
      tries++
    }
  }
console.log(tries, 'successful pursuit cases')
