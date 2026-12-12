'use strict'
// World north is always screen up. Both the pocket compass and the full
// dial use this bearing, independent of the order of icons on the rim.
function dialArt() {
  let marks = ''
  for (let n = 0; n < 48; n++)
    marks +=
      '<path d="M100 8v' +
      (n % 6 === 0 ? 13 : n % 2 ? 5 : 8) +
      '" stroke="' +
      (n % 6 ? '#bc975f' : '#ffe0a2') +
      '" stroke-width="' +
      (n % 6 === 0 ? 3 : 1.55) +
      '" transform="rotate(' +
      n * 7.5 +
      ' 100 100)"/>'
  for (let n = 0; n < 8; n++) {
    const y = n % 2 ? 51 : 45
    marks +=
      '<g transform="rotate(' +
      n * 45 +
      ' 100 100)"><path d="M100 ' +
      y +
      'L88 91 100 100Z" fill="#87ab96"/>' +
      '<path d="M100 ' +
      y +
      'L112 91 100 100Z" fill="#477980"/></g>'
  }
  return (
    '<svg class="dial" aria-hidden="true" viewBox="0 0 200 200">' +
    '<circle cx="100" cy="100" r="95" fill="#18374a" stroke="#ffd681" stroke-width="5"/>' +
    '<circle cx="100" cy="100" r="64" fill="#235163" stroke="#b48b55" stroke-width="1.5"/>' +
    marks +
    '<g text-anchor="middle" fill="#ffe9ab" font-family="Cinzel,Georgia" font-size="21">' +
    '<text x="100" y="40">N</text><text x="100" y="175">S</text><text x="32" y="108">W</text><text x="169" y="108">E</text></g>' +
    '<g class="needle"><path d="M19 100L100 82 182 100 100 118Z" fill="#fff3ba" stroke="#3a2331" stroke-width="4"/>' +
    '<path d="M22 100H100V117Z" fill="#94c6c1"/><path d="M100 82L181 100 100 117Z" fill="#ef432d"/>' +
    '<path d="M100 82L181 100H100Z" fill="#ff9560"/><circle cx="100" cy="100" r="12" fill="#ffcb64" stroke="#592937" stroke-width="3"/>' +
    '<circle cx="100" cy="100" r="6" fill="#4abfaf"/></g></svg>'
  )
}
const dialSVG = dialArt()
let targets = [],
  leaf = 0
const wheelCapacity = 10
const sameTarget = (a, b) => a && b && a.key === b.key && a.kind === b.kind
function needleAngle(t) {
  return (t && dist(hero, t) > 0.1 ? angle(hero, t) : -Math.PI / 2) + 'rad'
}
function targetIcon(p) {
  if (p.kind === 'pin')
    return '<svg viewBox="0 0 48 48"><path d="M24 46Q18 34 10 24A17 17 0 1 1 38 24Z" fill="#fb6746" stroke="#ffd288" stroke-width="3"/><circle cx="24" cy="16" r="7" fill="#fff0bd"/></svg>'
  if (p.kind === 'arch') {
    const key = 'arch' + p.key
    if (!pictures.has(key)) {
      const cv = document.createElement('canvas')
      cv.width = cv.height = 128
      const c = cv.getContext('2d')
      c.lineJoin = c.lineCap = 'round'
      c.fillStyle = biomes[p.key].tint
      c.beginPath()
      c.arc(64, 64, 61, 0, TAU)
      c.fill()
      vignette(c, p.key, 64, 65, 112)
      pictures.set(key, cv.toDataURL())
    }
    return '<img src="' + pictures.get(key) + '" alt="">'
  }
  return portraitOf(p.kind, p.kind === 'fruit' ? diet(p.key) : p.key)
}
function compassHud() {
  const b = $('#bearing'),
    t = state.target
  const key = t ? t.kind + '-' + t.key : 'north'
  if (b.dataset.key !== key) {
    b.dataset.key = key
    b.innerHTML =
      dialSVG + (t ? '<span class="charm">' + targetIcon(t) + '</span><span class="meters"></span>' : '')
  }
  b.querySelector('.needle').style.transform = 'rotate(' + needleAngle(t) + ')'
  if (t) {
    text(b.querySelector('.meters'), Math.round(dist(hero, t)) + ' m')
    b.dataset.help = t.label + ' · Tracking compass · C'
  } else b.dataset.help = 'Tracking compass · C'
  b.setAttribute('aria-label', b.dataset.help)
}
function wheelHTML() {
  targets = []
  function add(p, kind, key, label) {
    targets.push({ x: p.x, z: p.z, kind, key, label })
  }
  const t = state.target
  if (state.pin) targets.push(state.pin)
  for (const [k, [name]] of equipment.entries()) if (!has(k)) add(treasures[k], 'gear', k, name)
  for (const key of Object.keys(state.seen).map(Number)) {
    if (befriended(key)) continue
    add(state.seen[key], 'animal', key, animalName(key))
    const id = diet(key)
    const focus = t?.kind === 'fruit' && diet(t.key) === id
    if (!state.bag[id] && !targets.some((o) => o.kind === 'fruit' && diet(o.key) === id))
      add(focus ? t : fruitSite(key), 'fruit', focus ? t.key : key, foodName(id))
  }
  for (const [bio, b] of biomes.entries()) add(homeOf(bio), 'arch', bio, b.name)
  if (t && !targets.some((o) => sameTarget(o, t))) targets.unshift(t)
  leaf = Math.max(0, Math.floor(targets.findIndex((o) => sameTarget(o, t)) / wheelCapacity))
  return (
    '<div class="rose"><div class="ring"></div><div class="dialCase">' +
    dialSVG +
    '</div></div>' +
    '<div class="wheelCaption"><button id="prevRing" aria-label="Previous targets">‹</button>' +
    '<div id="reading" aria-live="polite"></div><button id="nextRing" aria-label="More targets">›</button></div>' +
    '<div id="wheelFooter"><button id="stopTracking">Stop tracking</button><span></span></div>'
  )
}
function wheelReading(t) {
  const label = t ? t.label : 'Choose a trail'
  let desc = 'Select an icon to track it'
  if (t) {
    const s = surface(t)
    const source =
      t.kind === 'fruit' ? 'For ' + animalName(t.key) : t.kind === 'arch' ? 'Stone arch' : biomes[s.bio].name
    desc = source + ' · ' + Math.round(dist(hero, t)) + ' m'
  }
  $('#reading').innerHTML = '<strong>' + label + '</strong><small>' + desc + '</small>'
}
function setCompass(t) {
  state.target = t
  if (t) state.started = true
  tone(t ? 720 : 392, 0.24, 0.048)
  save()
  compassHud()
  for (const btn of document.querySelectorAll('.ring button'))
    btn.setAttribute('aria-pressed', !!sameTarget(targets[+btn.dataset.index], t))
  $('#stopTracking').hidden = !t
  $('.rose .needle').style.transform = 'rotate(' + needleAngle(t) + ')'
  wheelReading(t)
}
function changeRing(step) {
  leaf = (leaf + step + Math.ceil(targets.length / wheelCapacity)) % Math.ceil(targets.length / wheelCapacity)
  drawWheel()
}
function drawWheel() {
  const ring = $('.ring'),
    first = leaf * wheelCapacity
  const part = targets.slice(first, first + wheelCapacity),
    n = part.length
  ring.replaceChildren()
  part.forEach((t, i) => {
    const a = (TAU * i) / n - Math.PI / 2
    const btn = document.createElement('button')
    btn.className = 'orbitItem'
    btn.dataset.index = first + i
    btn.dataset.target = t.kind + '-' + t.key
    btn.style.left = 50 + cos(a) * 39 + '%'
    btn.style.top = 50 + sin(a) * 39 + '%'
    btn.setAttribute('aria-label', t.label + (t.kind === 'fruit' ? ' for ' + animalName(t.key) : ''))
    btn.setAttribute('aria-pressed', !!sameTarget(t, state.target))
    btn.innerHTML = targetIcon(t)
    btn.onfocus = () => wheelReading(t)
    btn.onblur = () => wheelReading(state.target)
    btn.onpointerenter = () => wheelReading(t)
    btn.onpointerleave = () => wheelReading(state.target)
    btn.onclick = () => setCompass(t)
    ring.append(btn)
  })
  const pages = Math.ceil(targets.length / wheelCapacity)
  $('#prevRing').hidden = $('#nextRing').hidden = pages === 1
  $('#prevRing').onclick = () => changeRing(-1)
  $('#nextRing').onclick = () => changeRing(1)
  $('#stopTracking').hidden = !state.target
  $('#stopTracking').onclick = () => {
    setCompass(null)
    $('#close').focus()
  }
  $('.rose .needle').style.transform = 'rotate(' + needleAngle(state.target) + ')'
  text($('#wheelFooter span'), pages > 1 ? leaf + 1 + ' / ' + pages : '')
  wheelReading(state.target)
}
function wheelKey(e) {
  if (e.key === 'PageUp' || e.key === 'PageDown') {
    e.preventDefault()
    changeRing(e.key === 'PageDown' ? 1 : -1)
    return true
  }
  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return false
  e.preventDefault()
  const items = Array.from(document.querySelectorAll('.ring button'))
  const from = items.indexOf(document.activeElement)
  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
  items[from < 0 ? 0 : (from + step + items.length) % items.length].focus({ preventScroll: true })
  return true
}
