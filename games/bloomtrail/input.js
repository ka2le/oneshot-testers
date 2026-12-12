'use strict'
// A tap stays a tap everywhere, including the thumb zone. A second touch
// converts a gesture to zoom until every finger lifts, never to a walking tap.
const fingers = new Map()
let pinch = null
function cancelGesture() {
  drag = null
  pinch = null
  fingers.clear()
}
function fingerSpan() {
  const [a, b] = fingers.values()
  return Math.max(12, dist(a, b))
}
function pointerStart(e) {
  if (paused || e.button !== 0) return
  const touch = e.pointerType === 'touch'
  if (e.target !== field && !(touch && e.target.closest('#speech button'))) return
  if (!touch && (drag || fingers.size)) return
  field.setPointerCapture(e.pointerId)
  document.activeElement?.blur()
  hideTip()
  unlock()
  state.started = true
  if (!touch) {
    // As in Bloomwake, pressing selects the item or ground under the cursor.
    // Let the route continue after release, even if the camera has moved.
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, touch, last: -Infinity }
    aim(e.clientX, e.clientY)
    return
  }
  fingers.set(e.pointerId, point(e.clientX, e.clientY))
  if (fingers.size > 1) {
    stopWalk()
    drag = null
    if (fingers.size === 2) pinch = { span: fingerSpan(), zoom: state.zoom }
    return
  }
  if (pinch) return
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    active: false,
    touch,
    stick: e.clientX < width * 0.5 && e.clientY > height * 0.55,
    speech: e.target.closest('#speech button')?.p,
    strength: 1,
  }
}
function steerMouse(gesture, e) {
  // Ignore click jitter and limit pathfinding while dragging. On release,
  // include any last movement that came in before the next update.
  if (Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) <= 10) return
  if (e.type !== 'pointerup' && clock - gesture.last < 0.069) return
  gesture.x = e.clientX
  gesture.y = e.clientY
  gesture.last = clock
  go(ground(e.clientX, e.clientY))
}
function pointerMove(e) {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, point(e.clientX, e.clientY))
  if (pinch) {
    if (fingers.size === 2) projectWorld((pinch.zoom * fingerSpan()) / pinch.span)
    return
  }
  if (drag?.id !== e.pointerId) return
  if (!drag.touch) return steerMouse(drag, e)
  const x = e.clientX - drag.x,
    z = e.clientY - drag.y,
    r = Math.hypot(x, z)
  if (!drag.stick) {
    if (r > 11) drag.cancelTap = true
    return
  }
  if (!drag.active && r < 7) return
  if (!drag.active) stopWalk()
  drag.active = true
  // A floating, invisible stick. Small deflections let the traveller line
  // up with bridges. Recentering stops motion even before the finger lifts.
  drag.strength = clamp((r - 5) / 33)
  drag.dx = drag.strength ? x : 0
  drag.dz = drag.strength ? z : 0
}
function pointerEnd(e) {
  clearTimeout(pressTime)
  fingers.delete(e.pointerId)
  if (pinch) {
    if (!fingers.size) {
      cancelGesture()
      save()
    }
    return
  }
  if (drag?.id !== e.pointerId) return
  const gesture = drag
  drag = null
  if (e.type === 'pointerup' && !gesture.active && !gesture.cancelTap && !paused) {
    if (!gesture.touch) return steerMouse(gesture, e)
    if (gesture.speech) go(gesture.speech, gesture.speech)
    else aim(e.clientX, e.clientY)
  }
}
window.addEventListener('pointerdown', pointerStart, true)
window.addEventListener('pointermove', pointerMove)
window.addEventListener('pointerup', pointerEnd)
window.addEventListener('pointercancel', pointerEnd)
field.addEventListener('lostpointercapture', pointerEnd)
field.addEventListener('contextmenu', (e) => e.preventDefault())
field.addEventListener(
  'wheel',
  (e) => {
    if (paused || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    projectWorld(state.zoom * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -120, 120) * 0.0015))
  },
  { passive: false },
)
