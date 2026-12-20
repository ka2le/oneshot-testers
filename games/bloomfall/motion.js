'use strict'
// Positions are at the boots, metres and seconds. Use fixed ticks even when
// the display is running at 30, 60 or 144 Hz.
const tickSize = 1 / 120,
  runSpeed = 9.6,
  radius = 0.32,
  bodyHeight = 1.59
const coyoteTime = 0.12,
  bufferTime = 0.155
function place(floor, x = floor.x, face = 1) {
  return {
    x,
    y: floor.y,
    vx: 0,
    vy: 0,
    face,
    floor,
    grace: coyoteTime,
    pending: 0,
    spring: 0,
    drop: false,
    cut: false,
    extra: true,
    mantle: null,
    leaving: null,
    squash: 0,
  }
}
function pressJump(p) {
  p.pending = bufferTime
}
function approachSpeed(speed, target, amount) {
  return speed + clamp(target - speed, -amount, amount)
}
function movePlayer(p, floors, axis, held, double, emit) {
  const dt = tickSize,
    dir = Math.sign(axis)
  p.squash = Math.max(0, p.squash - dt)
  // Drop only through the current deck. A second deck catches the fall even
  // if Down is still held. A simultaneous jump always wins.
  if (p.drop && !p.pending && (p.floor?.thin || p.floor?.deck)) {
    p.leaving = p.floor
    p.floor = null
    p.y -= 0.09
    p.vy = -3.2
    p.grace = 0
    p.extra = true
  }
  p.drop = false
  if (p.mantle) {
    const m = p.mantle
    if (p.pending > 0) {
      // Spring directly from the handhold, even on a turn back out.
      p.mantle = null
      p.grace = coyoteTime
      p.extra = true
      p.vx = 4.2 * dir
    } else if (dir === -m.dir) {
      // Pulling away always releases the edge, including during the lift.
      p.mantle = null
      p.leaving = m.f
      p.vx = dir * 4
    } else {
      m.t = clamp(m.t + dt / m.duration)
      p.y = m.y + (m.f.y - m.y) * smooth(m.t * 1.42) + 0.09 * sin(Math.PI * m.t)
      p.x = m.x + (m.to - m.x) * smooth((m.t - 0.27) * 1.38)
      if (m.t < 1) return
      p.mantle = null
      p.floor = m.f
      p.vx = axis * 7.6
      p.extra = true
      p.squash = 0.1
    }
  }
  if (p.floor) {
    p.grace = coyoteTime
    p.extra = true
  }
  if (dir) p.face = dir
  const reversing = axis * p.vx < 0
  const apex = !p.floor && !p.cut ? smooth(1 - Math.abs(p.vy) / 5.4) : 0
  const accel = reversing ? 310 : p.floor ? 185 : dir ? 153 + 40 * apex : 94
  // Keep the last bit of momentum when coasting, but make a deliberate
  // midair correction as immediate as a turn on the ground.
  p.vx = approachSpeed(p.vx, (runSpeed + 0.47 * apex) * axis, accel * dt)
  if (p.pending > 0) {
    const groundJump = p.grace > 0
    // A buffered landing takes priority over an unused air jump.
    const landing =
      p.vy < -1 &&
      floors.some(
        (f) =>
          p.x > f.l - radius && p.x < f.r + radius && p.y >= f.y && p.y - f.y <= Math.min(0.82, -p.vy * 0.07),
      )
    if (groundJump || (double && p.extra && !landing)) {
      p.vy = groundJump ? 15.1 : 14.45
      p.spring = 0.05
      p.cut = false
      if (dir && Math.abs(p.vx) < 3.8 * Math.abs(axis)) p.vx = 3.8 * axis
      if (!groundJump) p.extra = false
      p.grace = p.pending = 0
      p.floor = p.leaving = null
      p.squash = 0
      emit(groundJump ? 'jump' : 'flap')
    }
  }
  p.pending = Math.max(0, p.pending - dt)
  p.grace = Math.max(0, p.grace - dt)
  p.spring -= dt
  if (!p.floor) {
    if (!held && p.spring <= 0 && p.vy > 0) p.cut = true
    // Ease through the apex. A short tap brakes the ascent over a few
    // ticks instead of snapping the vertical velocity to a fixed value.
    const rise = p.vy > 0
    const gravity = p.cut && p.vy > 4.9 ? 172 : (rise ? 37 : 48) - (rise ? 14 : 21) * apex
    p.vy = Math.max(-23, p.vy - gravity * dt)
  }
  const oldX = p.x,
    oldY = p.y
  let nextX = p.x + p.vx * dt,
    nextY = p.y + p.vy * dt
  let standing = null,
    edge = null
  for (const f of floors) {
    if (nextX < f.l - 0.58 || nextX > f.r + 0.58) continue
    const inside = nextX > f.l - radius && nextX < f.r + radius
    if (oldY >= f.y && nextY <= f.y && inside && (!standing || f.y > standing.y)) {
      standing = f
      continue
    }
    if (nextY >= f.y || oldY >= f.y) continue
    const side = oldX <= f.l - radius + 0.001 ? 1 : oldX >= f.r + radius - 0.001 ? -1 : 0
    if (!side) continue
    const lip = side > 0 ? f.l : f.r
    if (!f.thin && !f.deck && inside) {
      nextX = lip - side * radius
      p.vx = 0
    }
    // Only catch a face the player is steering into. Never pull someone
    // back onto the platform they deliberately ran off.
    if (
      !p.floor &&
      f !== p.leaving &&
      p.vy <= 0.8 &&
      dir === side &&
      f.y - nextY < 1.15 &&
      (lip - nextX) * side <= 0.5
    )
      edge = {
        f,
        t: 0,
        x: nextX,
        y: nextY,
        dir: side,
        to: lip + side * 0.54,
        duration: 0.079 + (f.y - nextY) * 0.042,
      }
  }
  p.x = nextX
  p.y = nextY
  if (standing) {
    if (!p.floor && p.vy < -3.1) {
      p.squash = 0.115
      p.impact = clamp(-p.vy / 17, 0.36, 1)
      emit('land')
    }
    p.y = standing.y
    p.vy = 0
    p.extra = true
    p.leaving = null
  } else if (p.floor) {
    p.leaving = p.floor
  } else if (edge) {
    p.mantle = edge
    p.vx = p.vy = 0
    emit('grab')
  }
  p.floor = standing
}

function danger(world, p, t) {
  for (const h of world.traps) {
    const x = Math.abs(p.x - h.x),
      y = p.y - h.y
    if (x > 6.9 || y < -0.08) continue
    if (h.kind === 'thorns' && x < 1.49 && y < 0.76 && y > -0.5) return h.kind
    if (h.kind === 'swing') {
      const bob = swingAt(h, t)
      const dx = Math.max(0, Math.abs(p.x - bob.x) - 0.22)
      const dy = bob.y - clamp(bob.y, p.y + 0.12, p.y + bodyHeight - 0.09)
      if (dx * dx + dy * dy < 0.67 ** 2) return h.kind
    }
    if (h.kind === 'maw' && !world.tamed && x < 2.85 && y >= -0.05 && y < 5.8) {
      if (h.woke === undefined || t - h.woke > 3.25) h.woke = t
      const bite = jawAt(t - h.woke)
      if (y + bodyHeight > 3.48 - bite * 2.58 || (bite > 0.12 && y < bite * 0.98)) return h.kind
    }
  }
  for (const pool of world.pools) {
    if (p.x > pool.l && p.x < pool.r && p.y < pool.y + 0.03) return pool.lava ? 'lava' : 'water'
  }
  return null
}
