'use strict'

// Keep input in screen space until the next simulation step. A swipe turns
// through the same angle whether the browser sends two events or twenty.
function turnView(p, input, dt) {
  if (input.pan || input.tilt) {
    const fraction = 1 - Math.exp(-dt * (input.touch ? 59 : 115))
    const dx = input.pan * fraction,
      dy = input.tilt * fraction
    input.pan -= dx
    input.tilt -= dy
    if (Math.abs(input.pan) < 0.00001) input.pan = 0
    if (Math.abs(input.tilt) < 0.00001) input.tilt = 0
    p.yaw = turn(p.yaw + dx)
    p.pitch = clamp(p.pitch + dy, -1.16, 1.14)
  }
}

function stickMotion(stick, x, y) {
  const radius = stick.radius
  const dx = x - stick.x,
    dy = y - stick.y
  const length = Math.hypot(dx, dy)
  const t = clamp((length / radius - 0.088) / 0.912)
  // Fine control near the resting point, with full throw before the thumb
  // reaches the edge. Float the origin on long strokes for quick reversals.
  const gain = (t * (0.64 + 0.36 * t)) / (length || 1)
  stick.dx = dx * gain
  stick.dy = dy * gain
  if (length > radius) {
    stick.x = x - (dx * radius) / length
    stick.y = y - (dy * radius) / length
  }
}

// Average the walking surface over a stride. This preserves ramps and ridges
// without reproducing every small stone in the camera's vertical motion.
function eyeHeight(x, s) {
  return (
    1.61 +
    0.28 * ground(x, s) +
    0.18 *
      (ground(x - 0.77, s - 0.68) +
        ground(x + 0.77, s + 0.68) +
        ground(x - 0.77, s + 0.68) +
        ground(x + 0.77, s - 0.68))
  )
}

// Project velocity along the tangent before contact, including at the edges
// of the valley. Simply clamping X at bends gave a sideways shove.
function slide(p, dt, minS, maxS) {
  const radius = 0.44
  let dx = p.vx * dt,
    ds = p.vs * dt
  for (const o of obstacles) {
    const sz = p.s - o.s
    if (Math.abs(sz) > 2.94) continue
    const sx = p.x - o.x,
      reach = radius + o.r
    const l2 = sx * sx + sz * sz
    if (l2 > (reach + 0.41) ** 2 || l2 < 0.00001) continue
    const dist = Math.sqrt(l2)
    const nx = sx / dist,
      ns = sz / dist
    const push = Math.min(0, dx * nx + ds * ns + Math.max(0, dist - reach))
    dx -= push * nx
    ds -= push * ns
  }
  const s = clamp(p.s + ds, minS, maxS)
  ds = s - p.s
  const side = Math.sign(p.x + dx - center(s))
  const extra = side * (p.x + dx - center(s)) - width(s) + radius
  if (extra > 0) {
    const slope = (side * (center(s + 0.06) - center(s - 0.06))) / 0.12 + (width(s + 0.06) - width(s - 0.06)) / 0.12
    // Pushing straight outward remains stationary. Advancing along a bank
    // follows the bend, without letting it accelerate the player.
    const correction = extra / (1 + slope * slope)
    const along = ds + correction * slope
    if (ds * along > 0 && Math.abs(along) < Math.abs(ds)) ds = along
    dx -= side * correction
    if (Math.abs(ds) < 0.00001) dx -= side * (extra - correction)
  }
  const x0 = p.x,
    s0 = p.s
  p.x += dx
  p.s += ds
  constrain(p, radius, minS, maxS)
  p.dx = (p.x - x0) / dt
  p.ds = (p.s - s0) / dt
  // Do not store pressure against a wall as momentum.
  if (Math.abs(p.dx - p.vx) > 0.005) p.vx = p.dx
  if (Math.abs(p.ds - p.vs) > 0.005) p.vs = p.ds
}

function movePlayer(run, dt, input) {
  const { p, g } = run
  turnView(p, input, dt)
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw)
  const magnitude = Math.hypot(input.right, input.forward)
  const speed = (p.slow > 0 ? 3.7 : 5.35) / Math.max(1, magnitude)
  const targetX = (input.right * c + input.forward * s) * speed
  const targetS = (input.forward * c - input.right * s) * speed
  // A firm stop, fast direction changes and a progressive start. The
  // exponential response is independent of the display refresh rate.
  const rate = magnitude < 0.01 ? 32 : p.vx * targetX + p.vs * targetS < 0 ? 27 : 18
  const blend = 1 - Math.exp(-dt * rate)
  p.vx = mix(p.vx, targetX, blend)
  p.vs = mix(p.vs, targetS, blend)
  if (magnitude === 0 && p.vx * p.vx + p.vs * p.vs < 0.0004) p.vx = p.vs = 0
  slide(p, dt, g.start + 0.48, g.end + (run.cleared ? 1.8 : -0.93))
  const stride = clamp(Math.hypot(p.dx, p.ds) / 5.35)
  p.move = mix(p.move, stride, 1 - Math.exp(-dt * 18))
  p.step += dt * stride * 10.6
  const wanted = eyeHeight(p.x, p.s)
  // A critically damped spring, with a safety bound on steep terrain.
  const diff = p.y - wanted,
    k = 22,
    vel = p.lift + k * diff
  const drag = Math.exp(-k * dt)
  p.y = wanted + clamp((diff + vel * dt) * drag, -0.26, 0.29)
  p.lift = (p.lift - k * vel * dt) * drag
}
