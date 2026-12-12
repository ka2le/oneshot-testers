'use strict'
const $ = (s) => document.querySelector(s),
  dialog = $('#panel'),
  content = $('section')
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'
const text = (el, v) => {
  if (el.textContent !== String(v)) el.textContent = v
}
let notifyUntil = 0,
  mode = '',
  returnFocus,
  mapPos,
  tipTime,
  pressTime,
  drag
function notify(msg, time = 2.7) {
  text($('#notice'), msg)
  $('#notice').hidden = false
  notifyUntil = clock + time
}
function mapView(canvas, full = false) {
  const c = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height,
    rs = world.rooms
  const x = rs.map((r) => r.x),
    z = rs.map((r) => r.z)
  const minX = Math.min(...x),
    maxX = Math.max(...x),
    minZ = Math.min(...z),
    maxZ = Math.max(...z)
  const k = full ? Math.min(w / (maxX - minX + 29), h / (maxZ - minZ + 29)) : w / 35
  const X = (p) => w / 2 + k * (p.x - (full ? (minX + maxX) / 2 : hero.x))
  const Y = (p) => h / 2 + k * (p.z - (full ? (minZ + maxZ) / 2 : hero.z))
  const seen = (p) => state.seen.includes(p.id)
  c.clearRect(0, 0, w, h)
  function dot(p, r, color, outline = 0) {
    c.fillStyle = color
    c.beginPath()
    c.arc(X(p), Y(p), r, 0, TAU)
    c.fill()
    if (outline) {
      c.strokeStyle = '#152a3a'
      c.lineWidth = outline
      c.stroke()
    }
  }
  for (const { a, b } of world.links) {
    c.lineWidth = k * 3
    c.strokeStyle = '#c2ab7b'
    c.beginPath()
    c.moveTo(X(a), Y(a))
    c.lineTo(X(b), Y(b))
    c.stroke()
  }
  for (const r of rs) {
    const color = biomes[r.bio].tint
    dot(r, r.radius * k, seen(r) ? color + '8c' : '#495768', 1.8)
    if (!full) {
      c.strokeStyle = '#eee0a587'
      c.lineWidth = k * 1.65
      c.lineCap = 'round'
      for (const p of r.paths) {
        c.beginPath()
        c.moveTo(X(r), Y(r))
        c.lineTo(X(p), Y(p))
        c.stroke()
      }
      for (const p of r.props) if (['cherry', 'pine'].includes(p.kind)) dot(p, 1.3 * k, '#1b5245a8')
    } else {
      c.strokeStyle = r === room ? '#fff5b4' : color
      c.lineWidth = r === room ? 6 : 3
      c.stroke()
    }
  }
  for (const e of world.mobs) if (!full && e.hp > 0) dot(e, 8, '#ff746d', 3)
  for (const p of world.chests)
    if (!p.open && (!full || seen(rs[p.room]) || p.rare)) {
      c.fillStyle = '#ffdc6b'
      c.strokeStyle = '#604026'
      c.lineWidth = 3
      c.fillRect(X(p) - 10, Y(p) - 8, 20, 16)
      c.strokeRect(X(p) - 10, Y(p) - 8, 20, 16)
    }
  const boss = world.mobs.find((e) => e.boss)
  dot(state.boss ? world.exit : boss, full ? 16 : 12, state.boss ? '#62ffe9' : '#ff716c', 4)
  c.save()
  c.translate(X(hero), Y(hero))
  c.rotate(hero.face)
  c.beginPath()
  c.moveTo(20, 0)
  c.lineTo(-14, -14)
  c.lineTo(-8, 0)
  c.lineTo(-14, 14)
  c.closePath()
  c.fillStyle = '#fff9ce'
  c.fill()
  c.lineWidth = 4
  c.strokeStyle = '#283649'
  c.stroke()
  c.restore()
  if (full) mapPos = rs.map((r) => ({ x: X(r) / w, y: Y(r) / h, r: Math.max(28, k * r.radius), room: r }))
}
function hud() {
  text($('#level'), state.level)
  text($('#hpNum'), Math.ceil(hero.hp) + ' / ' + maxHP())
  text($('#mpNum'), Math.floor(hero.mp) + ' / 60')
  $('#hp').style.width = (100 * hero.hp) / maxHP() + '%'
  $('#mp').style.width = (100 * hero.mp) / 60 + '%'
  $('#xp i').style.width = (100 * state.xp) / need() + '%'
  text($('h1'), room.boss ? 'Elder’s Rest' : biomes[room.bio].name)
  text($('#depth'), 'Depth ' + state.depth)
  $('#hint').hidden = state.started
  $('#notice').hidden = clock >= notifyUntil
  for (const [type, n] of [
    ['pack', state.fresh ? '!' : ''],
    ['skills', points()],
  ]) {
    const el = $('[data-panel="' + type + '"] em')
    el.hidden = !n
    text(el, n)
  }
  text($('#dashBtn b'), hero.dodge > 0 ? hero.dodge.toFixed(1) : '')
  text($('#bloomBtn b'), hero.bloom > 0 ? Math.ceil(hero.bloom) : hero.mp < 24 ? '24 MP' : '')
  mapView($('#map canvas'))
}
function row(name, body, key, val, cls = '') {
  return (
    '<div class="row"><div>' +
    name +
    '<small>' +
    body +
    '</small></div><button class="' +
    cls +
    '" data-do="' +
    key +
    '">' +
    val +
    '</button></div>'
  )
}
const stats = (item) =>
  item.dmg +
  ' power · ' +
  ['Balanced', 'Long reach', 'Fast strikes'][item.kind] +
  ['', ' · 27% critical', ' · Steals 3 HP', ' · +6 mana on hit'][item.affix || 0]
function pack() {
  state.fresh = false
  return (
    state.items
      .map(
        (item, i) =>
          '<div class="row item">' +
          icon('blade') +
          '<div class="loot">' +
          item.name +
          '<small class="' +
          (item.rare ? 'rare' : '') +
          '">' +
          (item.rare ? 'Rare' : 'Common') +
          ' · ' +
          stats(item) +
          '</small></div>' +
          (state.equip === i
            ? '<strong>Equipped</strong>'
            : '<button data-do="equip-' + i + '">Equip</button>') +
          '</div>',
      )
      .reverse()
      .join('') +
    (state.items.length > 1
      ? '<details><summary>Release spare weapons</summary><p>Keep your equipped weapon and permanently release the others.</p><button class="danger" data-do="release">Release ' +
        (state.items.length - 1) +
        ' spare</button></details>'
      : '')
  )
}
function skills() {
  const n = points()
  const node = (s, id) => {
    const learned = has(id),
      locked = id % 3 && !has(id - (id % 3))
    const refund = learned && (id % 3 !== 0 || (!has(id + 1) && !has(id + 2)))
    const btn = refund
      ? '<button class="secondary" data-do="refund-' + id + '">Refund</button>'
      : learned
        ? 'Learned'
        : locked
          ? '<small>Learn ' + branches[Math.floor(id / 3)][2][0] + ' first</small>'
          : n
            ? '<button data-do="learn-' + id + '">Learn</button>'
            : '<small>Needs 1 point</small>'
    return (
      '<div class="node ' +
      (learned ? 'learned' : '') +
      '"><div class="row"><div>' +
      s[0] +
      '<small>' +
      s[1] +
      '</small></div>' +
      btn +
      '</div></div>'
    )
  }
  return (
    '<div id="points">' +
    (n
      ? n + ' skill point' + (n > 1 ? 's' : '') + ' available'
      : state.level < 10
        ? 'Next point at level ' + (state.level + 1) + ' · ' + state.xp + ' / ' + need() + ' XP'
        : 'All skill points spent') +
    '</div>' +
    branches
      .map(
        ([ic, name, base, a, b], i) =>
          '<div class="branch"><h3>' +
          icon(ic) +
          name +
          '</h3>' +
          node(base, i * 3) +
          '<div class="forks">' +
          node(a, i * 3 + 1) +
          node(b, i * 3 + 2) +
          '</div></div>',
      )
      .join('')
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
    '<p>' +
    (storageOK
      ? 'Progress saves on this device.'
      : 'Storage unavailable. Allow browser storage to save progress.') +
    '</p>' +
    '<details><summary>How to play</summary><p>Tap the path to walk. Tap a foe to chase and slash until it falls. Hold the sword to hunt nearby foes. Walk over weapons and chests to collect them.</p>' +
    '<p>Windstep dodges in the direction you face. Leave red circles before they fill. Starbloom spends 24 mana to blast foes and restore 24 health. Slashing restores mana. Rest away from battle to heal.</p>' +
    '<p>Follow the bridges to the Hollow Elder. Once the guardian falls, walk through its arch for a new depth.</p>' +
    '<p>Move with WASD or arrows. E slashes, Space dodges, Q casts Starbloom. I opens your pack, K skills, M the map and Esc the menu.</p></details>' +
    '<details><summary>Start a new adventure</summary><p>This replaces your current dungeon, skills and weapons.</p><button data-do="restart" class="danger">Start over at level 1</button></details>' +
    '<button data-do="resume" class="wide">Resume</button>'
  )
}
function mapHTML() {
  return (
    '<canvas id="routeMap" width="1000" height="650" aria-label="Connected groves. Tap a visited grove to walk there."></canvas><p id="mapInfo">' +
    (state.boss ? 'The arch is open. Follow the turquoise dot.' : 'Defeat the Hollow Elder at the red dot.') +
    ' Tap a visited grove to walk there.</p>' +
    '<h3>' +
    biomes[room.bio].season +
    ' in the Hollow</h3><p>' +
    biomes[room.bio].story +
    '</p>' +
    '<small>Seasons belong to places. Boundary scavengers hunt on bridges because they need food from both sides.</small>'
  )
}
function character() {
  return (
    '<p>Level ' +
    state.level +
    ' · ' +
    state.xp +
    ' / ' +
    need() +
    ' XP</p><p>' +
    Math.ceil(hero.hp) +
    ' / ' +
    maxHP() +
    ' health · ' +
    Math.floor(hero.mp) +
    ' / 60 mana</p>' +
    row(weapon().name, power() + ' slash damage · ' + stats(weapon()), 'pack', 'Pack') +
    row('Talents', points() + ' points available', 'skills', 'Skills') +
    '<h3>Windstep</h3><p>Dash forward and evade strikes. Ready every ' +
    (has(6) ? 1.12 : 2.25) +
    ' seconds.</p><h3>Starbloom</h3><p>Deal ' +
    Math.ceil(power() * (has(4) ? 4.5 : 2.25)) +
    ' damage nearby and heal 24 health for 24 mana.</p>'
  )
}
function panel(type, refresh = false) {
  clearInput()
  if (!dialog.open) returnFocus = document.activeElement
  paused = true
  mode = type
  save()
  const entries = {
    pack: ['Weapon pack', pack],
    skills: ['Skill trees', skills],
    hero: ['The wanderer', character],
    menu: ['Bloomwake', menu],
    map: ['The Hollow · Depth ' + state.depth, mapHTML],
    fallen: [
      'Rest among the roots',
      () =>
        '<p>The grove will bring you back with your weapons, skills and experience intact.</p><button class="wide" data-do="revive">Return to the grove</button>',
    ],
    gate: [
      'The Hollow stirs',
      () =>
        '<p>A path unfurls beneath the Elder. Your weapons and skills travel with you. This depth will close behind you.</p><button class="wide" data-do="descend">Enter depth ' +
        (state.depth + 1) +
        '</button><button class="wide secondary" data-do="stay">Stay a little longer</button>',
    ],
  }
  const [title, body] = entries[type],
    top = refresh ? content.scrollTop : 0
  dialog.dataset.type = type
  text($('#heading'), title)
  $('#close').hidden = type === 'fallen'
  content.innerHTML = body()
  if (!dialog.open) dialog.showModal()
  content.scrollTop = top
  if (type === 'map') {
    const canvas = $('#routeMap')
    mapView(canvas, true)
    canvas.onclick = (e) => {
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left - rect.width * 0.5,
        y = e.clientY - rect.top - rect.height * 0.5
      const k = Math.min(rect.width / canvas.width, rect.height / canvas.height)
      const entry = mapPos.find(
        (q) => Math.hypot((q.x - 0.5) * canvas.width - x / k, (q.y - 0.5) * canvas.height - y / k) < q.r,
      )
      if (!entry) return
      const r = entry.room
      if (!state.seen.includes(r.id)) {
        text($('#mapInfo'), biomes[r.bio].name + ' is unexplored. Cross a bridge to reach it.')
        return
      }
      closePanel()
      begun = state.started = true
      go(r)
    }
  }
  if (!refresh)
    (type === 'fallen' ? content.querySelector('button') : $('#close')).focus({ preventScroll: true })
}
function closePanel() {
  if (mode === 'gate') {
    const center = world.rooms.find((r) => r.boss)
    Object.assign(hero, toward(world.exit, center, 0.39))
    stopWalk()
  }
  dialog.close()
  paused = false
  mode = ''
  hud()
  save()
  returnFocus?.focus({ preventScroll: true })
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  if (mode !== 'fallen') closePanel()
})
$('#close').onclick = closePanel
dialog.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-do]')
  if (!btn) return
  const [doIt, id] = btn.dataset.do.split('-'),
    n = Number(id)
  switch (doIt) {
    case 'full':
      try {
        const el = document.documentElement
        if (fullscreen()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document)
        else await (el.requestFullscreen || el.webkitRequestFullscreen).call(el)
        btn.textContent = fullscreen() ? 'Exit' : 'Enter'
      } catch {
        text(
          $('#fullError'),
          'Fullscreen is unavailable here. Open the game directly in a compatible browser or add it to your Home Screen.',
        )
      }
      return
    case 'sound':
      state.sound = !state.sound
      btn.textContent = state.sound ? 'On' : 'Off'
      unlock()
      tone(660)
      save()
      return
    case 'pack':
    case 'skills':
      return panel(doIt)
    case 'revive':
      revive()
      return closePanel()
    case 'restart':
      state = newState()
      start()
      notifyUntil = 0
      return closePanel()
    case 'descend':
      return descend()
    case 'resume':
    case 'stay':
      return closePanel()
    case 'learn':
      if (points() > 0 && !has(n) && (!(n % 3) || has(n - (n % 3)))) {
        state.learned.push(n)
        if (n === 3) hero.hp *= maxHP() / (maxHP() - 30)
        chime()
      }
      break
    case 'refund':
      state.learned = state.learned.filter((i) => i !== n)
      if (n === 3) hero.hp *= maxHP() / (maxHP() + 30)
      break
    case 'release':
      state.items = [weapon()]
      state.equip = 0
      break
    case 'equip':
      state.equip = n
      playerMesh()
      tone(480, 0.18, 0.04, 830)
      break
  }
  panel(mode, true)
  const key = doIt === 'learn' ? 'refund' : doIt === 'refund' ? 'learn' : doIt
  ;(content.querySelector('[data-do="' + key + '-' + id + '"]') || $('#close')).focus({ preventScroll: true })
})
function hideTip() {
  clearTimeout(tipTime)
  $('#tip').hidden = true
}
function help(el) {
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
  drag = null
  holding = false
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
    if (el.id === 'attackBtn') {
      holding = true
      el.setPointerCapture(e.pointerId)
      act('attack')
    } else if (e.pointerType !== 'mouse')
      pressTime = setTimeout(() => {
        long = true
        help(el)
      }, 470)
  })
  el.addEventListener('click', (e) => {
    if (long && e.detail) return
    if (el.dataset.panel) panel(el.dataset.panel)
    if (el.dataset.action && (el.id !== 'attackBtn' || !e.detail)) act(el.dataset.action)
  })
}
function aim(x, y, moveOnly = false) {
  const p = ground(x, y)
  let target = null,
    best = Infinity
  const test = (e, h, r) => {
    const q = screen(e, h),
      d = Math.hypot(x - q.x, (y - q.y) * 0.87)
    if (d < Math.max(24, scale * r) && d < best) {
      target = e
      best = d
    }
  }
  if (!moveOnly) {
    if (state.boss) test(world.exit, 1.9, 1.98)
    for (const c of world.chests) if (!c.open) test(c, 0.66, 1)
    for (const d of drops) test(d, 0.56, 0.78)
    for (const e of world.mobs) if (e.hp > 0) test(e, e.boss ? 1.82 : 0.77, e.boss ? 2.16 : 0.97)
  }
  if (target) go(target, target.hp ? target : null)
  else go(p)
}
field.onpointerdown = (e) => {
  if (paused || e.button !== 0) return
  field.setPointerCapture(e.pointerId)
  document.activeElement?.blur()
  hideTip()
  unlock()
  begun = state.started = true
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, last: clock }
  aim(e.clientX, e.clientY)
}
field.onpointermove = (e) => {
  if (drag?.id !== e.pointerId || clock - drag.last < 0.069) return
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) {
    aim(e.clientX, e.clientY, true)
    drag.last = clock
  }
}
function release(e) {
  clearTimeout(pressTime)
  if (drag?.id === e.pointerId) drag = null
  if (e.target.closest('#attackBtn')) holding = false
}
window.addEventListener('pointerup', release)
window.addEventListener('pointercancel', release)
window.addEventListener('keydown', (e) => {
  if (paused || e.altKey || e.ctrlKey || e.metaKey) return
  const k = e.key.toLowerCase(),
    panelName = { escape: 'menu', k: 'skills', i: 'pack', m: 'map' }[k]
  if (k === ' ' && document.activeElement?.matches('button:focus-visible')) return
  if (e.repeat) return
  if (panelName) {
    e.preventDefault()
    panel(panelName)
    return
  }
  if (!['a', 's', 'd', 'w', 'arrowup', 'arrowdown', 'arrowright', 'arrowleft', 'e', 'q', ' '].includes(k))
    return
  e.preventDefault()
  unlock()
  begun = state.started = true
  keys.add(k)
  if (k === ' ' || k === 'q') act(k === ' ' ? 'dash' : 'bloom')
})
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
window.addEventListener('blur', clearInput)
window.addEventListener('pagehide', save)
window.addEventListener('resize', () => {
  if (paused) draw(0, time)
})
document.addEventListener('fullscreenchange', () => {
  const btn = $('[data-do="full"]')
  if (btn) text(btn, fullscreen() ? 'Exit' : 'Enter')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    save()
    clearInput()
    if (begun && !paused) panel('menu')
  }
})
let last = 0,
  time = 0
function frame(now) {
  const dt = Math.min(0.13, (now - last) / 1000)
  last = now
  if (!paused) {
    const count = Math.ceil(dt * 60)
    for (let i = 0; i < count; i++) tick(dt / count)
    time += dt
    draw(dt, time)
    hud()
  }
  requestAnimationFrame(frame)
}
start()
hud()
requestAnimationFrame(frame)
