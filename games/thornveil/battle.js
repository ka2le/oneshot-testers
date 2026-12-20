'use strict'
const species = {
  // hits, aim height, speed, preferred spacing, cast cadence, projectile speed and damage
  hare: [3, 0.72, 3.8, 7.5, 2.4, 8.7, 10, 0xff6827],
  squirrel: [4, 0.78, 3.4, 12, 2.9, 11.8, 8, 0x68eaff],
  owl: [4, 2.25, 4, 13.5, 3.5, 9.3, 11, 0xdf88ff],
  stag: [7, 1.25, 3.95, 6, 3, 10, 13, 0xb8ff40],
  druid: [37, 2, 3.2, 12, 2.35, 12.4, 15, 0xff3856],
  fox: [4, 0.83, 4.65, 6.4, 2.45, 13.5, 11, 0xff60ce],
  boar: [7, 1.03, 3.3, 8, 3.1, 13, 17, 0xff782f],
  moth: [4, 2, 3.1, 12.5, 3.55, 7.5, 9, 0x7affbb],
}
const codeKind = { h: 'hare', s: 'squirrel', o: 'owl', t: 'stag', d: 'druid', f: 'fox', b: 'boar', m: 'moth' }
function createRun(index, emit) {
  const g = glades[index],
    s = g.start + 2.6
  const p = {
    x: center(s),
    s,
    y: eyeHeight(center(s), s),
    lift: 0,
    yaw: Math.atan2(center(s + 11) - center(s), 11),
    pitch: -0.072,
    vx: 0,
    vs: 0,
    dx: 0,
    ds: 0,
    hp: 100,
    immune: 0,
    slow: 0,
    hurt: 0,
    move: 0,
    step: 0,
  }
  const run = {
    p,
    g,
    time: 0,
    creatures: [],
    bolts: [],
    seeds: [],
    hazards: [],
    next: 0,
    shot: 0,
    locked: null,
    cooldown: 0.28,
    cleared: false,
    ended: '',
    started: false,
    emit,
    find: navigation(g),
    kills: 0,
    furthest: 2.6,
    lastCast: -1,
    lastRush: -1,
    lastKill: -10,
    ending: 0,
    streak: 0,
    healing: 0,
    surge: 0,
  }
  callPack(run)
  return run
}
function spawn(run, kind, x, s) {
  const [hits, height, speed, range, cadence, velocity, damage, color] = species[kind]
  const e = {
    kind,
    x,
    s,
    hits,
    hp: hits,
    height,
    speed,
    range,
    cadence,
    velocity,
    damage,
    color,
    side: Math.random() > 0.5 ? 1 : -1,
    phase: Math.random() * 10,
    strafe: Math.random() * 1.8 + 0.6,
    stuck: 0,
    timer: 1.35 + Math.random() * 1.55,
    charge: 0,
    hurt: 0,
    dodge: 0,
    stage: 0,
    cover: null,
    retreat: 0,
    awake: false,
    born: run.time,
    castTime: kind === 'druid' ? 0.93 : kind === 'boar' ? 1.04 : kind === 'fox' ? 0.73 : 0.67,
    rushing: kind === 'boar' || kind === 'fox',
    dash: 0,
    rest: 0,
    action: 0,
    velX: 0,
    velS: 0,
    moving: 0,
  }
  constrain(e, 0.69, run.g.start + 1.3, run.g.end - 1.6)
  e.y = ground(e.x, e.s) + height
  e.angle = Math.atan2(run.p.x - e.x, e.s - run.p.s)
  run.creatures.push(e)
  return e
}
function callPack(run) {
  const pack = run.g.packs[run.next++]
  for (const entry of pack[1].split(',')) {
    const [code, x, d] = entry.split(' '),
      s = run.g.start + Number(d)
    const e = spawn(run, codeKind[code], center(s) + Number(x), s)
    if (run.time > 0) run.emit('appear', e)
  }
}
function aim(run, dt, input) {
  // The staff tracks a moving enemy inside its cone. The camera and the
  // movement axes always stay under the player's control.
  const p = run.p,
    assist = input.touch ? 0.168 : 0.119
  let best = null,
    rank = Infinity
  for (const e of run.creatures) {
    const d = distance(e, p)
    if (!e.hp || d > 32 || (e.born > 0 && run.time - e.born < 0.21)) continue
    const dy = turn(Math.atan2(e.x - p.x, e.s - p.s) - p.yaw),
      dp = Math.atan2(e.y - p.y, d) - p.pitch
    const body = e.kind === 'druid' ? 1 : e.kind === 'boar' || e.kind === 'stag' ? 0.77 : 0.51
    const width = Math.min(0.59, assist + Math.atan2(body, d))
    const height = assist * 1.35 + Math.atan2(Math.max(body, e.height < 1 ? 0.94 : 0.73), d)
    const offset = (dy / width) ** 2 + (dp / height) ** 2
    if (offset > (run.locked === e ? 1.52 : 1)) continue
    const score = offset * (run.locked === e ? 0.66 : 1) + d * 0.006 - (e.dash > 0 ? 0.15 : 0)
    if (score >= rank || !clearLine(p, e)) continue
    best = e
    rank = score
  }
  run.locked = best
  run.shot = Math.max(0, run.shot - dt * 3.86)
  run.cooldown -= dt
  if (!best || run.cooldown > 0) return
  run.cooldown = run.surge > 0 ? 0.204 : 0.298
  run.shot = 1
  best.hp--
  best.awake = true
  best.hurt = 1
  if ((run.g.i > 0 || run.kills > 0) && Math.random() < 0.58 && best.dodge <= 0) {
    best.dodge = 0.43
    best.side *= -1
  }
  run.emit('cast', best)
  if (best.hp <= 0) {
    run.locked = null
    run.kills++
    run.streak = run.time - run.lastKill < 3.65 ? run.streak + 1 : 1
    run.lastKill = run.time
    if (run.streak === 3) {
      run.surge = 4.5
      run.streak = 0
      run.emit('surge', best)
    }
    run.emit('kill', best)
    if (run.kills % 3 === 0 || best.kind === 'stag' || best.kind === 'boar' || p.hp < 40)
      run.seeds.push({ x: best.x, s: best.s, y: ground(best.x, best.s) + 0.65 })
  } else {
    run.emit('hit', best)
    if ((best.kind === 'squirrel' || best.kind === 'stag') && best.hp === best.hits - 1 && !best.charge) {
      takeCover(run, best)
    }
    if (best.kind === 'druid' && best.hp === [25, 12][best.stage]) {
      best.stage++
      best.cadence -= 0.33
      for (const sign of [-1, 1]) {
        const s = clamp(p.s + 11 + sign * 3, run.g.start + 6, run.g.end - 6)
        const summoned = spawn(
          run,
          best.stage === 1 ? (sign > 0 ? 'hare' : 'fox') : sign > 0 ? 'moth' : 'owl',
          center(s) + sign * 6,
          s,
        )
        summoned.awake = true
        run.emit('appear', summoned)
      }
    }
  }
}
// A wounded caster can break the lock behind a nearby trunk. It heads
// for the far side, then comes back out at the opposite edge to cast.
function takeCover(run, e) {
  const { p, g } = run
  let cost = 4.75
  for (const o of obstacles) {
    if (o.pillar || Math.abs(o.s - e.s) > 6) continue
    const len = distance(p, o) || 1
    const ux = (o.x - p.x) / len,
      us = (o.s - p.s) / len
    const side = (e.x - o.x) * us - (e.s - o.s) * ux > 0 ? 1 : -1
    const q = { x: o.x + ux * (o.r + 0.7) + us * side * 0.44, s: o.s + us * (o.r + 0.7) - ux * side * 0.44 }
    if (q.s < g.start + 2 || q.s > g.end - 2 || Math.abs(q.x - center(q.s)) > width(q.s) - 1) continue
    q.y = ground(q.x, q.s) + e.height
    const d = distance(q, e)
    if (d >= cost || d < 0.65 || clearLine(q, p) || !clearLine(e, q, 0.14)) continue
    e.side = side
    e.cover = q
    e.retreat = Math.min(1.38, d / e.speed + 0.34)
    cost = d
  }
}
function releaseSpell(run, e) {
  const p = run.p,
    d = distance(e, p)
  const { kind, velocity, color } = e
  const lead = Math.min(0.74, d / velocity) * (0.46 + 0.09 * run.g.i)
  const tx = p.x + p.dx * lead,
    ts = p.s + p.ds * lead
  const ang = Math.atan2(tx - e.x, ts - e.s),
    slope = Math.atan2(p.y - 0.38 - e.y, Math.hypot(tx - e.x, ts - e.s))
  function shot(offset, vel, curve = 0) {
    const speed = vel * Math.cos(slope)
    run.bolts.push({
      kind,
      color,
      x: e.x,
      y: e.y,
      s: e.s,
      vx: speed * Math.sin(ang + offset),
      vs: speed * Math.cos(ang + offset),
      vy: vel * Math.sin(slope),
      life: 4,
      damage: e.damage,
      curve,
    })
  }
  if (kind === 'moth') {
    // Two slow crescents bend inward, leaving room for a sidestep.
    const bend = clamp(velocity / (d || 1), 0.29, 1.08)
    shot(-0.39, velocity, 0.78 * bend)
    shot(0.39, velocity, -0.78 * bend)
    shot(0, velocity * 1.22)
  } else if (kind === 'druid' || kind === 'stag' || kind === 'squirrel') {
    const spread = kind === 'squirrel' ? 0.125 : 0.21
    for (let i = -1; i <= 1; i++) shot(i * spread, velocity)
    if (kind === 'druid' && e.stage) {
      shot(-0.43, velocity)
      shot(0.43, velocity)
    }
  } else shot(0, velocity)
  run.emit('attack', e)
}

function lineUpRush(run, e) {
  const { p } = run
  const lead = e.kind === 'boar' ? 0.3 : 0.18
  const dx = p.x + p.dx * lead - e.x,
    ds = p.s + p.ds * lead - e.s
  const len = Math.hypot(dx, ds) || 1
  e.rx = dx / len
  e.rs = ds / len
  e.rushLength = clamp(len + 2.35, 4.4, e.kind === 'boar' ? 18 : 13)
}

function rush(run, e, dt) {
  const { g, p } = run
  const distanceLeft = Math.min(e.dash, dt * e.velocity)
  const tx = e.x + e.rx * distanceLeft,
    ts = e.s + e.rs * distanceLeft
  e.x = tx
  e.s = ts
  constrain(e, e.kind === 'boar' ? 0.76 : 0.5, g.start + 0.7, g.end - 1.25)
  e.y = ground(e.x, e.s) + e.height
  e.angle = Math.atan2(e.rx, -e.rs)
  e.dash -= distanceLeft
  e.action = clamp(e.dash / e.rushLength)
  const crash = Math.hypot(e.x - tx, e.s - ts) > 0.012
  const contact = distance(p, e) < (e.kind === 'boar' ? 1.39 : 1.04)
  if (contact) harm(run, e, e.damage)
  if (contact || crash || e.dash <= 0) {
    e.dash = 0
    e.action = 0
    e.rest = crash ? 1.26 : contact ? 0.57 : 0.83
    e.velX = e.velS = 0
    run.emit('shatter', e)
  }
}

function moveEnemy(run, e, dt) {
  const { p, g } = run,
    d = distance(e, p) || 0.01
  e.hurt = Math.max(0, e.hurt - dt * 4.4)
  e.action = Math.max(0, e.action - dt / 0.48)
  if (e.dash > 0) {
    rush(run, e, dt)
    return
  }
  if (e.rest > 0) {
    e.rest -= dt
    e.moving *= Math.exp(-dt * 12)
    return
  }
  if (!e.awake) {
    if (d > 22 && run.furthest < g.length - 6) return
    e.awake = true
  }
  const sees = d < 30 && clearLine(e, p, 0.11)
  const ux = (p.x - e.x) / d,
    us = (p.s - e.s) / d
  const angle = e.rushing && e.charge > 0 ? Math.atan2(e.rx, -e.rs) : Math.atan2(ux, -us)
  e.angle += turn(angle - e.angle) * (1 - Math.exp(-dt * 12))
  e.strafe -= dt
  e.dodge -= dt
  e.timer -= dt
  if (e.strafe < 0) {
    e.side *= -1
    e.strafe = 0.9 + Math.random() * 1.8
  }
  const wantsPath = !sees || e.stuck > 0.3
  let dx = 0,
    ds = 0
  e.retreat -= dt
  if (e.retreat > 0 && d > 4 && e.stuck < 0.21) {
    dx = e.cover.x - e.x
    ds = e.cover.s - e.s
    e.timer = Math.max(0.22, e.timer)
  } else if (wantsPath) {
    const next = run.find(e, p)
    dx = next.x - e.x
    ds = next.s - e.s
    const l = Math.hypot(dx, ds) || 1
    dx /= l
    ds /= l
  } else {
    const closure = clamp((d - e.range) / 3, -0.89, 1)
    const flanking = e.kind === 'fox' || (e.kind === 'hare' && g.i > 0 && run.creatures.length > 1)
    const opening = g.i === 0 && e.born === 0 && run.time < 1.6
    const slide =
      e.side * (opening ? 0.033 : e.dodge > 0 ? 1 : flanking ? 0.68 : Math.abs(closure) > 0.9 ? 0.18 : 0.41)
    dx = ux * closure + us * slide
    ds = us * closure - ux * slide
  }
  for (const other of run.creatures) {
    if (other === e || !other.hp) continue
    const gap = distance(e, other)
    if (gap < 2.8) {
      const push = ((2.8 - gap) * 0.46) / (gap || 1)
      dx += (e.x - other.x) * push
      ds += (e.s - other.s) * push
    }
  }
  if (e.charge > 0) {
    e.charge += dt / e.castTime
    if (e.rushing && e.charge < 0.33) lineUpRush(run, e)
    if (e.charge >= 1) {
      if (e.rushing) {
        e.dash = e.rushLength
        e.moving = 1
        e.action = 1
        run.emit('dash', e)
      } else if (sees && d < 27) {
        releaseSpell(run, e)
        e.action = 1
      }
      e.charge = 0
      e.timer = sees ? e.cadence * (0.81 + Math.random() * 0.22) - 0.13 * g.i : 0.38
    }
  } else if (
    e.timer <= 0 &&
    sees &&
    d < (e.rushing ? (e.kind === 'boar' ? 15 : 11) : 24) &&
    run.time - e.born > 0.85 &&
    run.time - run.lastCast > 0.19 &&
    (!e.rushing || run.time - run.lastRush > 1.24)
  ) {
    e.charge = 0.001
    run.lastCast = run.time
    if (e.rushing) {
      lineUpRush(run, e)
      run.lastRush = run.time
    }
    run.emit('charge', e)
    // The owl and druid mark the player's ground before striking it. Run
    // out of the ring even when there is cover between you and the caster.
    if (e.kind === 'owl' || e.kind === 'druid') {
      const crown = e.kind === 'druid'
      const count = crown ? 1 + e.stage : 1
      const radius = crown ? 2.85 - 0.37 * e.stage : 2.28
      // The final pattern traces the direction of travel. Turn away or
      // sidestep instead of endlessly circling the druid in one direction.
      const stride = Math.hypot(p.dx, p.ds)
      const vx = stride > 1 ? p.dx / stride : us,
        vs = stride > 1 ? p.ds / stride : -ux
      for (let j = 0; j < count; j++) {
        const x = p.x + vx * j * 3.25,
          s = p.s + vs * j * 3.25
        if (Math.abs(x - center(s)) > width(s) || s < g.start || s > g.end) continue
        run.hazards.push({ x, s, y: ground(x, s), radius, life: 1.64 + 0.41 * j, kind: e.kind, color: e.color })
      }
    }
  }
  const speed =
    (e.speed * (e.charge ? (e.rushing ? 0 : 0.18) : e.dodge > 0 ? 1.49 : 1)) / Math.max(1, Math.hypot(dx, ds))
  const ox = e.x,
    os = e.s
  const response = 1 - Math.exp(-dt * (wantsPath ? 22 : 12))
  e.velX = mix(e.velX, dx * speed, response)
  e.velS = mix(e.velS, ds * speed, response)
  e.x += dt * e.velX
  e.s += dt * e.velS
  constrain(e, 0.53, g.start + 0.65, g.end - 1.25)
  e.moving = mix(e.moving, clamp(Math.hypot(e.x - ox, e.s - os) / (dt * e.speed)), response)
  e.stuck = e.moving < 0.14 && !e.charge ? e.stuck + dt : 0
  if (e.stuck > 0.24 && e.stuck - dt <= 0.24) e.side *= -1
  e.y = ground(e.x, e.s) + e.height
}
function harm(run, src, damage) {
  const p = run.p
  if (p.immune > 0) return
  p.hp = Math.max(0, p.hp - damage)
  p.immune = 0.44
  p.hurt = 1
  p.from = turn(Math.atan2(src.x - p.x, src.s - p.s) - p.yaw)
  if (src.kind === 'squirrel') p.slow = 1.28
  run.emit('hurt', src)
  if (p.hp === 0) run.ended = 'death'
}
function tick(run, dt, input) {
  const { p, g } = run
  if (run.ended || dt <= 0) return
  run.time += dt
  run.healing = Math.max(0, run.healing - dt * 1.9)
  run.surge = Math.max(0, run.surge - dt)
  p.immune -= dt
  p.slow -= dt
  p.hurt = Math.max(0, p.hurt - dt * 2.35)
  movePlayer(run, dt, input)
  run.furthest = Math.max(run.furthest, p.s - g.start)
  if (!run.started && (p.move > 0.05 || input.aiming || input.idle < 0.5)) run.started = true
  if (!run.started) return
  if (g.packs[run.next] && run.furthest >= g.packs[run.next][0]) callPack(run)
  aim(run, dt, input)
  for (const e of run.creatures) if (e.hp) moveEnemy(run, e, dt)
  run.creatures = run.creatures.filter((e) => e.hp)
  for (const bolt of run.bolts) {
    const old = { x: bolt.x, s: bolt.s, y: bolt.y }
    if (bolt.curve && bolt.life > 1.75) {
      const a = bolt.curve * dt,
        c = Math.cos(a),
        s = Math.sin(a),
        vx = bolt.vx
      bolt.vx = vx * c + bolt.vs * s
      bolt.vs = bolt.vs * c - vx * s
    }
    bolt.x += bolt.vx * dt
    bolt.s += bolt.vs * dt
    bolt.y += bolt.vy * dt
    bolt.life -= dt
    if (!clearLine(old, bolt, 0.1) || ground(bolt.x, bolt.s) > bolt.y - 0.07) bolt.life = 0
    else if (distance(bolt, p) < 0.58 && bolt.y < p.y + 0.26 && bolt.y > p.y - 1.55) {
      harm(run, bolt, bolt.damage)
      bolt.life = 0
    }
    if (bolt.life <= 0) run.emit('shatter', bolt)
  }
  run.bolts = run.bolts.filter((b) => b.life > 0)
  for (const h of run.hazards) {
    h.life -= dt
    if (h.life <= 0) {
      if (distance(p, h) < h.radius) harm(run, h, 16)
      run.emit('burst', h)
    }
  }
  run.hazards = run.hazards.filter((h) => h.life > 0)
  run.seeds = run.seeds.filter((seed) => {
    const d = distance(p, seed)
    if (p.hp > 0 && p.hp < 100 && d < 4.2 && clearLine(seed, p)) {
      const pull = clamp((10 * dt) / d)
      seed.x = mix(seed.x, p.x, pull)
      seed.s = mix(seed.s, p.s, pull)
      seed.y = mix(seed.y, p.y - 0.25, pull)
    }
    if (p.hp > 0 && p.hp < 100 && d < 0.98) {
      p.hp = Math.min(100, p.hp + 21)
      run.healing = 1
      run.emit('heal', seed)
      return false
    }
    return true
  })
  if (!run.ended && !run.cleared && !run.creatures.length && run.next === g.packs.length) {
    run.cleared = true
    run.openTime = run.time
    run.bolts.length = 0
    run.hazards.length = 0
    run.emit('gate', g)
    if (g.i === 4) run.ended = 'victory'
  }
  if (run.cleared && p.s > g.end + 0.6) run.ended = 'next'
}
