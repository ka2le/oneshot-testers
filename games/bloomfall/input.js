'use strict'
const keys = new Set(),
  fingers = new Set()
let stick,
  axis = 0,
  tapDirection = 0
const jumpKeys = ['Space', 'KeyW', 'ArrowUp']
const steerKeys = { KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1 }
const held = () => fingers.size > 0 || jumpKeys.some((k) => keys.has(k))
function steering() {
  // Set keeps insertion order. Rolling from D to A turns immediately, then
  // releasing A hands control back to D without needing another keydown.
  let direction = 0
  for (const k of keys) if (steerKeys[k]) direction = steerKeys[k]
  return direction || axis || tapDirection
}
function clearInput() {
  keys.clear()
  fingers.clear()
  stick = null
  axis = tapDirection = 0
  hero.pending = 0
  hero.drop = false
}
function startInput() {
  unlock()
  state.started = true
  document.activeElement?.blur()
  $('#tip').hidden = true
}
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  const k = e.code
  if (k === 'KeyM' || k === 'Escape') {
    e.preventDefault()
    if (e.repeat) return
    if (paused && (k === 'Escape' || dialog.dataset.type === 'map')) closePanel()
    else openPanel(k === 'KeyM' ? 'map' : 'menu')
    return
  }
  if (
    paused ||
    (k === 'Space' && !keys.size && !stick && document.activeElement?.matches('button:focus-visible'))
  )
    return
  const jump = jumpKeys.includes(k)
  const drop = k === 'ArrowDown' || k === 'KeyS'
  if (!jump && !steerKeys[k] && !drop) return
  e.preventDefault()
  if (e.repeat || keys.has(k)) return
  startInput()
  // A new physical press is an edge even if another binding is still held.
  if (jump) pressJump(hero)
  if (drop) hero.drop = true
  if (steerKeys[k]) tapDirection = steerKeys[k]
  keys.add(k)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))

// Each thumb owns its role from touch-down to release, even if it strays
// across the middle. Slide the origin at full throw for quick reversals.
field.addEventListener('pointerdown', (e) => {
  if (paused || (e.pointerType === 'mouse' && e.button !== 0)) return
  e.preventDefault()
  field.setPointerCapture(e.pointerId)
  startInput()
  if (e.clientX < width * 0.5) {
    if (!stick) stick = { id: e.pointerId, x: e.clientX, y: e.clientY }
  } else {
    pressJump(hero)
    fingers.add(e.pointerId)
  }
})
field.addEventListener('pointermove', (e) => {
  if (stick?.id !== e.pointerId) return
  const span = clamp(width * 0.04, 19, 26)
  const dx = clamp(e.clientX - stick.x, -span, span)
  stick.x = e.clientX - dx
  axis = Math.sign(dx) * clamp((Math.abs(dx) - 3) / (span * 0.67))
  if (axis) tapDirection = axis
  const dy = e.clientY - stick.y
  if (dy < 0) stick.y = e.clientY
  if (dy > 38 && Math.abs(dx) < 11) {
    hero.drop = true
    stick.y = e.clientY
  }
})
function release(e) {
  fingers.delete(e.pointerId)
  if (stick?.id === e.pointerId) {
    stick = null
    axis = 0
    if (e.type !== 'pointerup') tapDirection = 0
  }
}
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) field.addEventListener(name, release)
field.addEventListener('contextmenu', (e) => e.preventDefault())
window.addEventListener('blur', clearInput)
window.addEventListener('pagehide', saveRun)
window.addEventListener('resize', () => {
  resize()
  draw(0)
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    saveRun()
    clearInput()
    if (state.started && !paused) openPanel('menu')
  }
})
let last = 0,
  accumulator = 0
function frame(now) {
  const dt = last ? Math.min((now - last) / 1000, 0.075) : 0
  last = now
  if (!paused && !document.hidden) {
    accumulator += dt
    while (accumulator >= tickSize && !paused) {
      simulate(steering(), held())
      tapDirection = 0
      accumulator -= tickSize
    }
    music()
    draw(dt)
  } else accumulator = 0
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
