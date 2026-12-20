'use strict'
const $ = (id) => document.getElementById(id)
const canvas = $('forest'),
  menu = $('menu'),
  enter = $('enter'),
  hud = $('hud'),
  health = $('health')
const checkpointKey = 'thornveil.crown.1'
const controlsKey = 'thornveil.controls'
const sense = $('sense'),
  sound = $('sound')
function saveControls() {
  $('value').textContent = sense.value + '%'
  sense.setAttribute('aria-valuetext', sense.value + '%')
  sense.style.setProperty('--speed', (Number(sense.value) - 40) / 1.2 + '%')
  try {
    localStorage.setItem(controlsKey, JSON.stringify({ speed: sense.valueAsNumber, sound: sound.checked }))
  } catch {}
}
try {
  const prefs = JSON.parse(localStorage.getItem(controlsKey))
  if (Number.isFinite(prefs?.speed)) sense.value = prefs.speed
  if (prefs?.sound === false) sound.checked = false
} catch {}
saveControls()
sense.addEventListener('input', saveControls)
sound.addEventListener('change', saveControls)
let progress = 0,
  mode = 'title',
  run,
  view,
  locked = false,
  failed = false
try {
  const saved = Number(localStorage.getItem(checkpointKey))
  if (Number.isInteger(saved) && glades[saved]) progress = saved
} catch {}
const input = {
  touch: matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0,
  right: 0,
  forward: 0,
  aiming: false,
  idle: 99,
  pan: 0,
  tilt: 0,
}
let stick,
  look,
  keys = new Set(),
  last = 0,
  cacheHP
function resetControls() {
  keys.clear()
  stick = null
  look = null
  input.forward = input.right = 0
  input.pan = input.tilt = 0
  input.aiming = false
  input.idle = 99
}
function hint() {
  const controls = input.touch
    ? 'Drag <b>lower left</b> to move &nbsp; · &nbsp; <b>Right</b> to aim'
    : '<b>WASD</b> to move &nbsp; · &nbsp; <b>Mouse</b> to aim'
  $('hint').innerHTML =
    controls +
    (mode === 'paused'
      ? '<br>Three quick kills speed up your spells.'
      : '<br>Auto-fire &nbsp; · &nbsp; ' + (input.touch ? 'Tap health to pause' : 'Esc to pause'))
}
function show(state) {
  mode = state
  resetControls()
  hud.hidden = true
  menu.hidden = false
  menu.dataset.state = state
  $('preferences').hidden = state !== 'paused'
  if (document.pointerLockElement === canvas) document.exitPointerLock()
  if (state === 'title') {
    if (progress) {
      enter.firstElementChild.textContent = 'Continue'
      $('subtitle').textContent = glades[progress].name
    }
    hint()
    return
  }
  if (state === 'paused') {
    forestAudio.pause()
    $('heading').textContent = 'Paused'
    $('subtitle').textContent = run.g.name
    enter.firstElementChild.textContent = 'Resume'
    hint()
  } else if (state === 'death') {
    $('heading').textContent = 'You fell'
    $('subtitle').textContent = run.g.name
    enter.firstElementChild.textContent = 'Try again'
    $('hint').textContent =
      run.g.i >= 2
        ? 'Dodge charges sideways. Leave the glowing circles.'
        : 'Step sideways to dodge. Green crystals restore health.'
  } else if (state === 'victory') {
    $('heading').textContent = 'Curse broken'
    $('subtitle').textContent = 'The forest is free of the Dark Druid.'
    enter.firstElementChild.textContent = 'Play again'
    $('hint').textContent = 'All five groves freed'
    progress = 0
    try {
      localStorage.removeItem(checkpointKey)
    } catch {}
  }
  if (!input.touch) enter.focus({ preventScroll: true })
}
function graphicsError(message) {
  failed = true
  forestAudio.pause()
  if (document.pointerLockElement === canvas) document.exitPointerLock()
  mode = 'error'
  menu.hidden = false
  menu.dataset.state = mode
  hud.hidden = true
  $('heading').textContent = 'Thornveil'
  $('subtitle').textContent = message
  $('hint').textContent = 'Use a WebGL 2 browser with graphics acceleration enabled.'
  enter.firstElementChild.textContent = 'Reload'
}
function notify(event, o) {
  const p = run.p
  if (sound.checked && (event !== 'shatter' || distance(p, o) < 10)) {
    const spatial = o?.x !== undefined && event !== 'cast'
    const pan = spatial ? Math.sin(Math.atan2(o.x - p.x, o.s - p.s) - p.yaw) : 0
    const cue = event === 'burst' ? 'bloom' : event
    forestAudio.play(cue, o?.kind || '', pan, spatial ? distance(p, o) : 0, o?.castTime, o, p)
  }
  view.effect(event, o, run)
}
function checkpoint(i, previous) {
  progress = i
  try {
    localStorage.setItem(checkpointKey, String(i))
  } catch {}
  run = createRun(i, notify)
  if (previous) {
    // Leave the player inside the next clearing with a continuous view.
    const p = run.p
    Object.assign(p, {
      x: previous.x,
      s: previous.s,
      y: previous.y,
      yaw: previous.yaw,
      pitch: previous.pitch,
      step: previous.step,
      lift: previous.lift,
      vx: previous.vx,
      vs: previous.vs,
      dx: previous.dx,
      ds: previous.ds,
      move: previous.move,
    })
    run.started = true
    if (sound.checked) forestAudio.play('checkpoint')
  }
  view.begin(run)
  cacheHP = -1
}
function lockMouse() {
  if (!input.touch && !locked && canvas.requestPointerLock) {
    try {
      canvas.requestPointerLock()?.catch(() => {})
    } catch {}
  }
}
function begin() {
  if (failed) return location.reload()
  const resume = mode === 'paused'
  try {
    if (sound.checked) forestAudio.start()
    if (!view) view = makeView(canvas)
    if (!resume) checkpoint(progress)
    resetControls()
    menu.hidden = true
    hud.hidden = false
    mode = 'play'
    enter.blur()
    last = 0
    lockMouse()
    draw(0)
  } catch (e) {
    console.error(e)
    graphicsError('The forest could not be drawn.')
  }
}
function draw(dt) {
  const { p } = run
  view.draw(run, dt)
  if (cacheHP !== p.hp) {
    $('life').style.transform = 'scaleX(' + p.hp / 100 + ')'
    health.setAttribute('aria-label', 'Pause game. Health ' + p.hp + ' out of 100.')
    cacheHP = p.hp
  }
  const tint = $('damage')
  tint.style.opacity = Math.max(
    p.hurt,
    run.healing * 0.52,
    p.slow > 0 ? 0.27 : 0,
    p.hp < 25 ? 0.22 + 0.1 * Math.sin(run.time * 4) : 0,
  )
  if (p.hurt > 0) {
    const from = p.from || 0
    const x = Math.round(50 - 34 * Math.sin(from)),
      y = Math.round(50 + 28 * Math.cos(from))
    tint.style.background =
      'radial-gradient(ellipse at ' + x + '% ' + y + '%,transparent 34%,#9f072457 61%,#e71323ce 89%)'
  } else
    tint.style.background =
      run.healing > 0
        ? 'radial-gradient(ellipse at center, transparent 46%, #5fffaab0)'
        : p.slow > 0
          ? 'radial-gradient(ellipse at center,transparent 37%,#00c3fff4)'
          : ''
}
function pause() {
  if (mode === 'play') show('paused')
}
function aimBy(dx, dy, touch) {
  if (mode !== 'play') return
  const base = touch ? clamp(2.4 / Math.min(innerWidth, innerHeight), 0.0035, 0.0071) : 0.00222
  const sens = base * sense.valueAsNumber * 0.01
  input.pan += dx * sens
  input.tilt -= dy * sens * (touch ? 0.71 : 0.93)
  input.idle = 0
}
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'play' || e.button !== 0) return
  e.preventDefault()
  const touch = e.pointerType !== 'mouse'
  input.touch = touch
  if (!touch) {
    lockMouse()
    if (locked) return
  }
  const x = e.clientX,
    y = e.clientY
  try {
    canvas.setPointerCapture(e.pointerId)
  } catch {}
  // A floating quarter ellipse in the lower left. Bind each thumb for
  // its entire gesture so the two roles never switch mid-drag.
  if (touch && (x / (innerWidth * 0.5)) ** 2 + ((innerHeight - y) / (innerHeight * 0.62)) ** 2 <= 1) {
    if (!stick)
      stick = {
        id: e.pointerId,
        x,
        y,
        dx: 0,
        dy: 0,
        radius: clamp(Math.min(innerWidth, innerHeight) * 0.124, 40, 67),
      }
  } else if (!look) {
    look = { id: e.pointerId, x, y, touch }
    input.aiming = true
    input.idle = 0
  }
})
canvas.addEventListener('pointermove', (e) => {
  if (mode !== 'play' || locked) return
  if (stick?.id === e.pointerId) {
    stickMotion(stick, e.clientX, e.clientY)
  } else if (look?.id === e.pointerId) {
    aimBy(e.clientX - look.x, e.clientY - look.y, look.touch)
    look.x = e.clientX
    look.y = e.clientY
  }
})
function release(e) {
  if (stick?.id === e.pointerId) stick = null
  if (look?.id === e.pointerId) {
    look = null
    input.aiming = false
  }
}
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, release)
document.addEventListener('pointerlockchange', () => {
  const was = locked
  locked = document.pointerLockElement === canvas
  if (locked) {
    look = null
    input.aiming = false
  } else if (was) pause()
})
document.addEventListener('mousemove', (e) => {
  if (locked) aimBy(e.movementX, e.movementY, false)
})
document.addEventListener('contextmenu', (e) => e.preventDefault())
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault()
    if (!e.repeat) {
      if (mode === 'paused') begin()
      else pause()
    }
    return
  }
  if (mode !== 'play') {
    if (e.target instanceof HTMLInputElement) return
    if (!e.repeat && ['Space', 'Enter'].includes(e.code)) {
      e.preventDefault()
      begin()
    }
    return
  }
  if (['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.code)) {
    e.preventDefault()
    keys.add(e.code)
  }
})
document.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('resize', () => {
  view?.resize()
})
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause()
    forestAudio.pause()
  }
})
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  graphicsError('The browser lost its graphics connection.')
})
enter.addEventListener('click', (e) => {
  if (e.pointerType) input.touch = e.pointerType !== 'mouse'
  begin()
})
health.addEventListener('click', pause)
let endTime = 0
function frame(now) {
  if (mode === 'play') {
    const elapsed = last ? (now - last) * 0.001 : 0.016
    // Let the simulation follow real frame timing without jumping ahead
    // by a whole stall when the OS interrupts a frame.
    const dt = clamp(elapsed, 0, 0.082)
    last = now
    view.frameTime(elapsed)
    input.idle += dt
    input.right = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + (stick?.dx || 0)
    input.forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS')) - (stick?.dy || 0)
    const mx = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))
    const my = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))
    if (mx || my) aimBy(mx * dt * 866, my * dt * 570, false)
    const steps = Math.ceil(dt * 90)
    for (let i = 0; i < steps; i++) tick(run, dt / steps, input)
    if (run.ended === 'next') checkpoint(run.g.i + 1, run.p)
    if (run.ended) {
      if (!endTime) {
        endTime = now
        if (sound.checked) forestAudio.play(run.ended)
      }
      if (run.ended === 'victory') {
        run.ending = ease((now - endTime) / 1760)
        run.time += dt
        run.shot = Math.max(0, run.shot - dt * 4)
        run.p.move *= Math.exp(-dt * 12)
        run.p.hurt = Math.max(0, run.p.hurt - dt * 3)
        hud.hidden = true
      }
      if (now - endTime > (run.ended === 'death' ? 420 : 1950)) {
        endTime = 0
        show(run.ended)
      }
    } else {
      endTime = 0
      const danger = run.creatures.reduce((v, e) => v + (e.awake ? 0.27 : 0), 0)
      if (sound.checked) forestAudio.update(dt, run.g.i, run.p.move, clamp(danger), run.p.hp, run.p.step)
    }
    draw(dt)
  }
  requestAnimationFrame(frame)
}
for (let i = 0; i < 45; i++) {
  const star = document.createElement('i')
  star.style.cssText =
    'left:' +
    Math.random() * 100 +
    '%;top:' +
    Math.random() * 110 +
    '%;animation-delay:-' +
    Math.random() * 12 +
    's;animation-duration:' +
    (5 + Math.random() * 6) +
    's;scale:' +
    (0.45 + Math.random() * 0.72)
  $('cinders').append(star)
}
show('title')
requestAnimationFrame(frame)
