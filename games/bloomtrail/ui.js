'use strict'
const $ = (s) => document.querySelector(s),
  dialog = $('#panel'),
  content = $('section')
const text = (el, v) => {
  if (el.textContent !== String(v)) el.textContent = v
}
let notifyUntil = 0,
  mode = '',
  returnFocus,
  tipTime,
  pressTime
function notify(msg, time = 2.7) {
  text($('#notice'), msg)
  $('#notice').hidden = false
  notifyUntil = clock + time
}

// Portraits use the same creature and food meshes the player sees on the trail.
let studio
const pictures = new Map()
function picture(kind, key) {
  const name = kind + key
  if (pictures.has(name)) return pictures.get(name)
  if (!studio) {
    studio = new T.WebGLRenderer({ antialias: true, alpha: true })
    studio.setSize(138, 138)
  }
  const stage = new T.Scene()
  const lamp = new T.DirectionalLight(0xffeccf, 2.1)
  lamp.position.set(-5, 9, 5)
  stage.add(new T.HemisphereLight(0xfffaff, 0xd7c3ff, 2.19), lamp)
  const o = group(stage)
  const animal = kind === 'animal'
  if (animal) creatureModel(o, key >> 2, key % 4)
  else if (kind === 'gear') gearModel(o, key)
  else fruitModel(o, key % fruits.length, key >= fruits.length)
  o.traverse((child) => {
    if (child.isSprite) child.visible = false
  })
  const r = animal
    ? Math.max(key >> 2 === 7 ? 1.39 : 0.94, species[key >> 2].height * 0.59)
    : kind === 'gear'
      ? 1
      : 0.704
  const lens = new T.OrthographicCamera(-r, r, r, -r, 0.1, 18)
  const h = animal ? species[key >> 2].height * 0.47 : kind === 'gear' ? 0 : 0.09
  lens.position.set(-2.2, 3.8 + h, 8)
  lens.lookAt(0, h, 0)
  studio.render(stage, lens)
  const url = studio.domElement.toDataURL()
  dispose(o)
  pictures.set(name, url)
  return url
}
const portraitOf = (kind, k) => '<img src="' + picture(kind, k) + '" alt="">'
const fruitIcon = (k) => portraitOf('fruit', k)
let speech = [],
  lastMini = -1
function bubbles() {
  const close = nearby
    .filter((p) => p.kind === 'animal' && available(p) && dist(p, hero) < 5.4)
    .sort((a, b) => dist(hero, a) - dist(hero, b))
    .slice(0, 2)
  const placed = []
  for (const p of close) {
    const k = diet(p.key),
      ready = !!state.bag[k]
    const q = screen(p, p.y + species[p.type].height + 0.55)
    if (q.y < 60 || q.x < 26 || q.x > width - 26) continue
    const heroPt = screen(hero, groundY(hero) + 1.4)
    if (
      Math.abs(q.x - heroPt.x) < scale * 0.75 + (width < 740 ? 57 : 74) &&
      Math.abs(q.y - 19 - heroPt.y) < scale * 0.86 + 20
    )
      q.y = heroPt.y - scale * 1.1 - 9
    const index = placed.length
    if (!speech[index]) {
      const button = document.createElement('button')
      $('#speech').append(button)
      speech.push(button)
    }
    const el = speech[index]
    if (el.p !== p || el.ready !== ready) {
      el.p = p
      el.ready = ready
      el.className = (ready ? 'ready ' : '') + (p.v === 3 ? 'gold' : '')
      el.innerHTML = fruitIcon(k) + (ready ? 'Feed ' : '') + foodName(k) + (ready ? '' : '?')
      el.setAttribute(
        'aria-label',
        animalName(p.key) + ' wants ' + foodName(k) + (ready ? '. Feed' : '. Find fruit'),
      )
      el.onclick = () => {
        unlock()
        state.started = true
        go(p, p)
      }
    }
    el.hidden = false
    const half = el.offsetWidth / 2
    const pos = { x: clamp(q.x, half + 5, width - half - 5), y: q.y }
    const overlaps = placed.some(
      (other) => Math.abs(other.x - pos.x) < half + other.half + 5 && Math.abs(other.y - pos.y) < 50,
    )
    if (overlaps) {
      el.hidden = true
      continue
    }
    placed.push({ ...pos, half })
    el.style.left = pos.x + 'px'
    el.style.top = pos.y + 'px'
  }
  for (let i = placed.length; i < speech.length; i++) {
    speech[i].hidden = true
    speech[i].p = null
    speech[i].onclick = null
  }
}
function hud() {
  const s = surface(hero),
    b = biomes[s.bio]
  text($('h1'), b.name)
  text($('#depth'), dist(hero, origin) < 21 ? 'Eternal spring' : wildName(s))
  text($('#count b'), state.friends.length + ' / ' + species.length * 4)
  $('#notice').hidden = clock >= notifyUntil
  $('#hint').hidden = state.started
  const p = actionTarget(),
    act = $('#action')
  act.hidden = !p
  if (p) {
    const k = p.key
    const title =
      p.kind === 'animal'
        ? (state.bag[diet(k)] ? 'Feed ' : 'Find ') + foodName(diet(k))
        : p.kind === 'fruit'
          ? 'Pick ' + foodName(k)
          : 'Open chest'
    if (act.dataset.title !== title + k) {
      act.dataset.title = title + k
      const art = p.kind === 'gear' ? portraitOf('gear', k) : fruitIcon(p.kind === 'animal' ? diet(k) : k)
      const verb =
        p.kind === 'gear' ? 'Open' : p.kind === 'fruit' ? 'Pick' : state.bag[diet(k)] ? 'Feed' : 'Find'
      act.setAttribute('aria-label', title)
      act.innerHTML = art + verb + '<kbd>E</kbd>'
    }
  }
  compassHud()
  if (clock - lastMini > 0.115 || lastMini < 0) {
    miniMap()
    lastMini = clock
  }
  bubbles()
}
function row(name, body, key, val, cls = '') {
  return (
    '<div class="row"><div>' +
    name +
    '<small>' +
    body +
    '</small></div>' +
    (key ? '<button class="' + cls + '" data-do="' + key + '">' + val + '</button>' : '') +
    '</div>'
  )
}
function fullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement)
}
function menu() {
  return (
    row('Fullscreen', '', 'full', fullscreen() ? 'Exit' : 'Enter') +
    '<small id="fullError" role="status"></small>' +
    row('Music & effects', '', 'sound', state.sound ? 'On' : 'Off') +
    (Math.abs(state.zoom - 1) > 0.001
      ? row('Zoom · ' + Math.round(state.zoom * 100) + '%', '', 'resetZoom', 'Reset')
      : '') +
    '<p>' +
    (storageOK
      ? 'Progress saves automatically in this browser.'
      : '<span id="storage">Storage unavailable. Allow browser storage to save this walk.</span>') +
    '</p>' +
    '<details><summary>How to play</summary>' +
    '<p>Seasons belong to places in the Hollow. Walk through the flowering arch and across the bridge to explore them all.</p>' +
    '<p>Tap or click to walk. Drag the mouse to change direction, or use WASD or the arrow keys. On touchscreens, steer with your thumb in the lower left. Pinch or scroll to zoom.</p>' +
    '<p>Tap fruit or walk over it. Tap a creature to offer food or track its favourite fruit. E or Space works up close. Fruit grows back after a few minutes.</p>' +
    '<p>Each coat can join you once. Explore distant stretches of the same season for rarer colours. Golden animals want shiny fruit. Use the field guide to revisit an animal you’ve seen.</p>' +
    '<p>Track travel gear in your pack. Visit stone arches to unlock return trips on the map.</p>' +
    '<p>I opens your pack, F your field guide, C your compass, M your map and Esc the menu.</p></details>' +
    '<details><summary>Grow a new world</summary><p>This replaces your world, friends, gear and sightings with a fresh seed.</p>' +
    '<button data-do="restart" class="danger">Replace this world</button></details>' +
    '<button data-do="resume" class="wide">Resume</button>'
  )
}
function panel(type, refresh = false) {
  clearInput()
  if (!dialog.open) returnFocus = document.activeElement
  paused = true
  mode = type
  save()
  const entries = {
    wheel: ['Tracking compass', wheelHTML],
    pack: ['Travel pack', pack],
    friends: ['Field guide · ' + state.friends.length + ' / ' + species.length * 4, guide],
    map: ['The Hollow', mapHTML],
    menu: ['Bloomtrail', menu],
  }
  const [title, body] = entries[type],
    top = refresh ? content.scrollTop : 0
  dialog.dataset.type = type
  text($('#heading'), title)
  content.innerHTML = body()
  if (!dialog.open) dialog.showModal()
  content.scrollTop = top
  if (type === 'map') drawMap()
  if (type === 'wheel') drawWheel()
  if (!refresh) $('#close').focus({ preventScroll: true })
}
function closePanel() {
  dialog.close()
  mode = ''
  paused = false
  lastMini = -1
  hud()
  save()
  returnFocus?.focus({ preventScroll: true })
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  closePanel()
})
$('#close').onclick = closePanel
dialog.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-do]')
  if (!btn) return
  const [action, num] = btn.dataset.do.split('-'),
    k = Number(num)
  switch (action) {
    case 'full':
      try {
        const el = document.documentElement
        if (fullscreen()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document)
        else await (el.requestFullscreen || el.webkitRequestFullscreen).call(el)
        text(btn, fullscreen() ? 'Exit' : 'Enter')
      } catch {
        text(
          $('#fullError'),
          'Fullscreen is unavailable here. Open the game directly in a compatible browser.',
        )
      }
      return
    case 'resetZoom':
      projectWorld(1)
      draw(0, clock)
      panel('menu', true)
      $('#close').focus()
      return
    case 'sound':
      state.sound = !state.sound
      text(btn, state.sound ? 'On' : 'Off')
      unlock()
      tone(660)
      save()
      return
    case 'gear':
      pointTo(treasures[k], equipment[k][0], 'gear', k)
      break
    case 'food':
      trackFruit(k)
      break
    case 'seen':
      trackAnimal(k)
      break
    case 'item':
    case 'relic':
    case 'species':
    case 'coat':
      return selectEntry(action, k, btn)
    case 'unpin':
      if (state.target?.kind === 'pin') state.pin = null
      state.target = null
      save()
      if (mode === 'map') {
        drawMap()
        $('#close').focus()
        return
      }
      break
    case 'restart':
      state = { ...newState(), zoom: state.zoom, sound: state.sound }
      bookPage = 0
      selected = {}
      packChoice = null
      start()
      notifyUntil = 0
      break
  }
  closePanel()
})

function hideTip() {
  clearTimeout(tipTime)
  $('#tip').hidden = true
}
function help(el) {
  if (!el.dataset.help) return
  const tip = $('#tip'),
    rect = el.getBoundingClientRect()
  text(tip, el.dataset.help)
  tip.hidden = false
  tip.style.left =
    clamp(rect.left + rect.width * 0.5, tip.offsetWidth * 0.5 + 7, width - tip.offsetWidth * 0.5 - 7) + 'px'
  tip.style.top = (rect.top < height * 0.5 ? rect.bottom + 14 : rect.top - tip.offsetHeight - 25) + 'px'
  tipTime = setTimeout(hideTip, 3100)
}
function clearInput() {
  keys.clear()
  cancelGesture()
  stopWalk()
  clearTimeout(pressTime)
  hideTip()
}
for (const el of document.querySelectorAll('#hud button')) {
  let long = false
  el.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') tipTime = setTimeout(() => help(el), 450)
  })
  el.addEventListener('pointerleave', hideTip)
  el.addEventListener('focus', () => {
    if (el.matches(':focus-visible')) help(el)
  })
  el.addEventListener('blur', hideTip)
  el.addEventListener('pointerdown', (e) => {
    hideTip()
    long = false
    unlock()
    if (e.pointerType !== 'mouse')
      pressTime = setTimeout(() => {
        long = true
        help(el)
      }, 470)
  })
  el.addEventListener('click', (e) => {
    if (long && e.detail) return
    if (el.dataset.panel) panel(el.dataset.panel)
    if (el.id === 'action') {
      const p = actionTarget()
      if (p) {
        stopWalk()
        interact(p)
      }
    }
  })
}
function aim(x, y) {
  let target = null,
    best = Infinity
  for (const p of visibleItems()) {
    const h = p.kind === 'animal' ? species[p.type].height * 0.48 : 0.66
    const q = screen(p, p.y + h),
      d = Math.hypot(x - q.x, (y - q.y) * 0.87)
    if (d < Math.max(23, scale * (p.kind === 'fruit' ? 0.72 : 0.98)) && d < best) {
      target = p
      best = d
    }
  }
  go(target || ground(x, y), target)
}
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  const k = e.key.toLowerCase(),
    name = { escape: 'menu', c: 'wheel', f: 'friends', i: 'pack', m: 'map' }[k]
  if (paused) {
    if (mode === 'wheel' && wheelKey(e)) return
    if (name && k !== 'escape' && !e.repeat) {
      e.preventDefault()
      if (mode === name) closePanel()
      else panel(name)
    }
    return
  }
  if (k === ' ' && document.activeElement?.matches('button:focus-visible')) return
  if (e.repeat) return
  if (name) {
    e.preventDefault()
    panel(name)
    return
  }
  if (!['a', 's', 'd', 'w', 'arrowup', 'arrowdown', 'arrowright', 'arrowleft', 'e', ' '].includes(k)) return
  e.preventDefault()
  unlock()
  state.started = true
  keys.add(k)
  if (k === 'e' || k === ' ') {
    const p =
      actionTarget() ||
      nearest(
        hero,
        visibleItems().filter((q) => dist(hero, q) < 5.4),
      )
    if (p) go(p, p)
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
window.addEventListener('blur', clearInput)
window.addEventListener('pagehide', save)
window.addEventListener('resize', () => {
  cancelGesture()
  if (paused) draw(0, clock)
  if (mode === 'map') drawMap()
  else if (!paused) hud()
})
document.addEventListener('fullscreenchange', () => {
  const btn = $('[data-do="full"]')
  if (btn) text(btn, fullscreen() ? 'Exit' : 'Enter')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    save()
    clearInput()
    if (state.started && !paused) panel('menu')
  }
})
let last = 0
function frame(now) {
  const dt = Math.min(0.13, (now - last) / 1000)
  last = now
  if (!paused) {
    const n = Math.ceil(dt * 45)
    for (let i = 0; i < n; i++) tick(dt / n)
    draw(dt, clock)
    hud()
  }
  requestAnimationFrame(frame)
}
if (matchMedia('(pointer:coarse)').matches)
  $('#hint').innerHTML = 'Drag lower left to walk <i></i> Pinch to zoom'
start()
draw(0, 0)
hud()
requestAnimationFrame(frame)

function celebratePick(kind, k, p) {
  packChoice = { action: kind === 'gear' ? 'relic' : 'item', k }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const pt = screen(p, p.y + 1.25)
  const dest = $('[data-panel="pack"]').getBoundingClientRect()
  const item = document.createElement('img')
  item.src = picture(kind, k)
  item.alt = ''
  item.className = 'pickup'
  item.style.left = pt.x + 'px'
  item.style.top = pt.y + 'px'
  $('#hud').append(item)
  const dx = dest.left + dest.width / 2 - pt.x,
    dy = dest.top + dest.height / 2 - pt.y
  const anim = item.animate(
    [
      { transform: 'translate(-50%,-50%) scale(.6)' },
      { transform: 'translate(-50%,-135%) scale(1.25)', offset: 0.3 },
      { transform: 'translate(-50%,-150%) scale(1.15)', offset: 0.51 },
      { transform: 'translate(-50%,-50%) translate(' + dx + 'px,' + dy + 'px) scale(.38)', opacity: 0.7 },
    ],
    { duration: kind === 'gear' ? 1430 : 830, easing: 'ease-in-out' },
  )
  anim.onfinish = () => item.remove()
}
dialog.addEventListener('click', (e) => {
  if (mode === 'wheel' && (e.target === dialog || e.target === content)) closePanel()
})
