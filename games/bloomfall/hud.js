'use strict'
const text = (el, v) => {
  if (el.textContent !== String(v)) el.textContent = v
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
  else fruitModel(o, key % fruits.length, key >= fruits.length)
  o.traverse((child) => {
    if (child.isSprite) child.visible = false
  })
  const r = animal ? Math.max(key >> 2 === 7 ? 1.39 : 0.94, species[key >> 2].height * 0.59) : 0.704
  const lens = new T.OrthographicCamera(-r, r, r, -r, 0.1, 18)
  const h = animal ? species[key >> 2].height * 0.47 : 0.09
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

const dialog = $('#panel'),
  content = $('section'),
  isMobile = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
const wish = $('#wish'),
  pointer = $('#pointer'),
  hint = $('#hint'),
  mini = $('#map canvas').getContext('2d')
let returnFocus,
  notifyUntil = 0,
  lastMini = -1,
  introEnds = Infinity
function notify(msg, duration = 2.8) {
  text($('#notice'), msg)
  notifyUntil = clock + duration
}
const animalIcon = (i) => portraitOf('animal', regions[i].type * 4 + world.dens[i].coat)
const controls = () =>
  isMobile
    ? 'Drag left half to move <i></i> Hold right half to jump'
    : 'A / D or ← → to move <i></i> Hold Space to jump'
function placeLabel(el, x, y) {
  el.style.left = Math.round(x) + 'px'
  el.style.top = Math.round(y) + 'px'
}
function compass() {
  const x = (n) => 128 + (n - hero.x) * 5.45,
    y = (n) => 146 - (n - cam.focus) * 7.1
  const tint = mini.createLinearGradient(0, 0, 0, 230)
  tint.addColorStop(0, '#255772')
  tint.addColorStop(0.52, '#76c0b5')
  tint.addColorStop(1, '#28354b')
  mini.fillStyle = tint
  mini.fillRect(0, 0, 256, 256)
  for (let k = -10; k <= 10; k++) {
    const px = k * 22 + 128 - ((hero.x * 0.6) % 44)
    mini.fillStyle = k % 2 ? '#33566f55' : '#f7f4bf55'
    mini.beginPath()
    mini.moveTo(px - 60, 164)
    mini.lineTo(px, 86 + 23 * sin(7 * k))
    mini.lineTo(px + 60, 164)
    mini.fill()
  }
  for (const f of level.floors) {
    if (Math.abs(f.x - hero.x) > 34) continue
    const l = x(f.l),
      top = y(f.y)
    mini.fillStyle = '#253348'
    mini.fillRect(l, top, f.w * 5.45, f.thin ? 10 : f.deck ? 12 : 220)
    if (!f.thin) {
      mini.fillStyle = '#455468'
      mini.fillRect(l + 3, top + 8, f.w * 5.45 - 6, f.deck ? 4 : 12)
    }
    mini.fillStyle = biomes[regions[f.area].bio].tint
    mini.fillRect(l, top, f.w * 5.45, 7)
  }
  for (const p of level.pools) {
    mini.fillStyle = '#2c2d45'
    mini.fillRect(x(p.l), y(p.y), p.w * 5.45 + 1, 190)
    mini.fillStyle = p.lava ? '#ff824b' : '#58d8eb'
    mini.fillRect(x(p.l), y(p.y), p.w * 5.45 + 1, 14)
  }
  function mark(X, Y, r, color) {
    mini.beginPath()
    mini.arc(x(X), y(Y), r, 0, TAU)
    mini.fillStyle = color
    mini.fill()
    mini.lineWidth = 3
    mini.strokeStyle = '#29243b'
    mini.stroke()
  }
  for (const h of level.traps) mark(h.x, h.y + 1.7, 6, '#ff634f')
  for (const d of level.dens) mark(d.x, d.y + 2.9, 10, befriended(d.area) ? '#79ffd5' : '#ffc180')
  for (const h of level.harvest) if (!collected(h.area)) mark(h.x, h.y + 1.7, 9.5, fruits[h.type].color)
  mark(hero.x, hero.y + 1.3, 10, '#fffdd3')
  mini.font = '800 27px Nunito, sans-serif'
  mini.textAlign = 'center'
  mini.fillStyle = '#ffeda9'
  mini.fillText('W', 41, 90)
  mini.fillText('E', 215, 90)
}
function hud() {
  text($('h1'), regions[area].name)
  const under = (hero.floor || world.floors[state.at])?.below
  text(
    $('#depth'),
    under
      ? ['Root cellar', 'Ember halls', 'Snow tunnels', 'Honey vaults', 'Steam gardens', 'Rose gallery'][area]
      : regions[area].season,
  )
  text($('#count b'), state.friends.length + ' / ' + regions.length)
  if (clock - lastMini > 0.075) {
    compass()
    lastMini = clock
  }
  const d = level.dens.find((o) => Math.abs(hero.x - o.x) < 8.6)
  wish.hidden = true
  if (d) {
    const pos = project(d.x, d.y + species[d.type].height + (d.type === 0 ? 0.35 : 0.51))
    const key = d.area + (befriended(d.area) ? 'fed' : collected(d.area) ? 'ready' : 'ask')
    if (wish.dataset.key !== key) {
      wish.dataset.key = key
      wish.className = befriended(d.area) ? 'heart' : collected(d.area) ? 'ready' : ''
      wish.innerHTML = befriended(d.area)
        ? '♥'
        : fruitIcon(d.type) + fruitName(d.area) + (collected(d.area) ? '!' : '?')
    }
    wish.hidden = pos.x < 45 || pos.x > width - 45 || pos.y < 75 || pos.y > height
    const body = project(hero.x, hero.y + 1)
    const overlaps =
      Math.abs(pos.x - body.x) < 74 + 0.65 * scale && Math.abs(pos.y - body.y - 26) < 1.17 * scale + 22
    wish.style.opacity = overlaps ? 0.08 : 1
    placeLabel(wish, pos.x, pos.y - 7 - sin(clock * 2.8) * 2)
  }
  const dest = objective()
  if (
    !state.dropHint &&
    state.started &&
    clock >= notifyUntil &&
    hero.floor?.deck &&
    hero.floor.area &&
    !hero.floor.below &&
    !lost &&
    !befriended(5)
  ) {
    state.dropHint = true
    notify(
      isMobile ? 'Swipe down on the left to drop through a bridge' : 'Press ↓ or S to drop through a bridge',
      3.4,
    )
  }
  pointer.hidden = true
  if (dest) {
    const q = project(dest.x, dest.y)
    const dir = q.x > width - 18 ? 1 : q.x < 18 ? -1 : 0
    if (dir || q.y < 60 || q.y > height || (dest.branch && Math.abs(hero.x - dest.x) > 1.5)) {
      const key = dest.area + '-' + !!dest.creature + '-' + !!dest.portal
      if (pointer.dataset.key !== key) {
        pointer.dataset.key = key
        pointer.innerHTML = dest.portal
          ? '✦'
          : dest.creature
            ? animalIcon(dest.area)
            : fruitIcon(regions[dest.area].type)
      }
      pointer.hidden = false
      const angle = dir ? (dir < 0 ? 180 : 0) : q.y < 60 ? -90 : 90
      pointer.style.setProperty('--angle', angle + 'deg')
      placeLabel(
        pointer,
        clamp(q.x, 40, width - 40),
        clamp(q.y - 40, Math.min(height * 0.39, 160), height - 90),
      )
    }
  }
  if (state.started && introEnds === Infinity) introEnds = clock + 2.8
  if (onRoof() || dest?.portal || hasWings()) introEnds = 0
  if (clock < introEnds && !hint.innerHTML) hint.innerHTML = controls()
  hint.hidden = clock > introEnds || clock < notifyUntil
  $('#notice').hidden = clock >= notifyUntil
}
function mapView() {
  const backdrop =
    '<svg aria-hidden="true" viewBox="0 0 600 322" preserveAspectRatio="none">' +
    '<path d="M75 248L167 136L300 210L433 136L525 248M300 210V49" fill="none" stroke="#eec36d" stroke-width="4" stroke-dasharray="6 6"/></svg>'
  const marks = regions
    .map((r, i) => {
      const open = state.visited.includes(i)
      const tag = open ? 'button' : 'div'
      const hint =
        i === 5 && !open
          ? '5 friends'
          : i > 2 && !open && !hasWings()
            ? 'Wings'
            : befriended(i)
              ? '♥'
              : collected(i)
                ? 'Bring fruit'
                : open
                  ? fruitName(i)
                  : 'Unvisited'
      return (
        '<' +
        tag +
        ' class="den mark' +
        i +
        (area === i ? ' here' : '') +
        '"' +
        (open ? ' data-arch="' + i + '" aria-label="Travel to ' + r.name + '"' : '') +
        '>' +
        '<span>' +
        (open ? animalIcon(i) : '◇') +
        '</span>' +
        r.name +
        '<small>' +
        hint +
        '</small></' +
        tag +
        '>'
      )
    })
    .join('')
  return (
    '<div class="kingdom">' +
    backdrop +
    marks +
    '</div>' +
    '<p>Select a lit arch to travel. You keep every fruit you find.</p>' +
    '<p>' +
    (befriended(5)
      ? 'Every creature is safe.'
      : openKeep()
        ? 'The Crown is open. Feed the guardian at the top of the keep.'
        : hasWings()
          ? 'Double jump to reach the outer towers.'
          : 'Feed three creatures to grow wings. Search both the vaults and the treetops.') +
    '</p>'
  )
}
function menu() {
  return (
    '<div class="bar"><button data-do="resume">Resume</button><button data-do="map">Travel map</button>' +
    '<button data-do="sound">Sound ' +
    (state.sound ? 'on' : 'off') +
    '</button></div>' +
    '<p>Find each creature’s favorite fruit and bring it close. Watch for dead trees. A Hollow Elder can swallow anyone who stops inside.</p>' +
    '<p>Move with A and D or the arrow keys. Jump with Space, W or ↑. On a touchscreen, drag on the left half and press the right half to jump.</p>' +
    '<p>Press ↓ or S, or swipe down on the left, to drop through a bridge. Hold jump for height and steer into a ledge to climb. ' +
    (hasWings() ? 'Jump again in the air to spread your wings.' : 'Three friends unlock a second jump.') +
    '</p>' +
    '<div class="row"><small>Castle ' +
    state.seed +
    '</small><button data-do="new">New castle</button></div>' +
    (storageOK
      ? ''
      : '<p id="storage">Progress is temporary here. Allow browser storage to save this castle.</p>')
  )
}
function openPanel(mode) {
  clearInput()
  $('#tip').hidden = true
  if (!dialog.open) returnFocus = document.activeElement
  paused = true
  saveRun()
  const entries = {
    menu: ['Bloomfall', menu],
    map: ['The Living Keep', mapView],
    new: [
      'Grow a new castle?',
      () =>
        '<p>The paths and fruit will change. This replaces your current castle and its friendships.</p>' +
        '<div class="bar"><button data-do="menu">Keep exploring</button><button class="danger" data-do="replace">New castle</button></div>',
    ],
    won: [
      'The roots release',
      () =>
        '<div class="friends">' +
        regions.map((_, i) => animalIcon(i)).join('') +
        '</div><p>Six friends fed. The guardian has pried open the Elder’s jaws and the last of the trapped creatures have slipped out.</p>' +
        '<p>Journey time ' +
        Math.floor(state.time / 60) +
        ' min ' +
        Math.floor(state.time % 60) +
        ' s</p>' +
        '<div class="bar"><button data-do="resume">Keep exploring</button><button data-do="new">New castle</button></div>',
    ],
  }
  dialog.dataset.type = mode
  text($('#heading'), entries[mode][0])
  content.innerHTML = entries[mode][1]()
  if (!dialog.open) dialog.showModal()
  content.scrollTop = 0
  $('#close').focus({ preventScroll: true })
}
function closePanel() {
  dialog.close()
  paused = false
  lastMini = -1
  saveRun()
  returnFocus?.focus({ preventScroll: true })
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  closePanel()
})
$('#close').onclick = closePanel
content.addEventListener('click', (e) => {
  const btn = e.target.closest('button')
  if (!btn) return
  const action = btn.dataset.do
  if (btn.dataset.arch !== undefined) {
    travel(Number(btn.dataset.arch))
    closePanel()
  } else if (action === 'resume') closePanel()
  else if (action === 'sound') {
    state.sound = !state.sound
    text(btn, state.sound ? 'Sound on' : 'Sound off')
    if (state.sound) {
      unlock()
      tone(660)
    } else audio?.suspend().catch(() => {})
    saveRun()
  } else if (action === 'replace') {
    for (const node of nearby.values()) dispose(node.root)
    nearby.clear()
    particles = []
    state = { ...newRun(), sound: state.sound }
    startWorld()
    scenery = createVista(vista, state.seed)
    drawCanopy = createCanopy(state.seed)
    resetCamera()
    introEnds = Infinity
    notifyUntil = promptUntil = 0
    closePanel()
  } else openPanel(action)
})
for (const btn of document.querySelectorAll('[data-panel]')) {
  const tip = $('#tip')
  function showTip() {
    if (paused) return
    const rect = btn.getBoundingClientRect()
    text(tip, btn.dataset.help)
    tip.hidden = false
    placeLabel(tip, Math.min(width - 72, rect.left + rect.width * 0.5), rect.bottom + 12)
  }
  btn.onmouseenter = showTip
  btn.onfocus = () => {
    if (btn.matches(':focus-visible')) showTip()
  }
  btn.onblur = btn.onmouseleave = () => {
    tip.hidden = true
  }
  btn.onclick = () => {
    tip.hidden = true
    openPanel(btn.dataset.panel)
  }
}
