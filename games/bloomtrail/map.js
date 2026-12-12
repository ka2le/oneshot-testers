'use strict'
// Sample the walkable world directly. No distant game chunks need to be loaded.
function relief(center, span, res, paper = false, rows = res) {
  const cv = document.createElement('canvas')
  cv.width = res
  cv.height = rows
  const c = cv.getContext('2d'),
    data = c.createImageData(res, rows)
  const tint = paper
    ? [0xc1db93, 0xf1ad70, 0xd4e7ed, 0xf6d88c, 0x6bb78b, 0xb3c38a]
    : biomes.map((b) => parseInt(b.tint.slice(1), 16))
  const rand = random(7151)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < res; i++) {
      const x = center.x + ((i - res * 0.5) * span) / res,
        z = center.z + ((j - rows * 0.5) * span) / res
      const s = surface({ x, z }),
        b = biomes[s.bio]
      const path = onBridge(x, z) || (x * x + z * z >= 108 && s.trail < 1.6)
      const col = path ? 0xffe6ae : s.depth > 0 ? b.water : tint[s.bio]
      const shade = path ? 1 : s.depth > 0 ? 0.98 - 0.21 * s.depth : 0.96 - s.patch * 0.23 + s.slope * 0.09
      const k = (i + j * res) * 4,
        paperInk = paper ? 0.72 : 1
      const pigment = paper ? (0.64 * shade + 0.38) * paperInk : shade
      const fleck = paper ? rand() * 14 - 7 : 0
      data.data[k] = (col >> 16) * pigment + (1 - paperInk) * 255 + fleck
      data.data[k + 1] = ((col >> 8) & 255) * pigment + (1 - paperInk) * 236 + fleck
      data.data[k + 2] = (col & 255) * pigment + (1 - paperInk) * 182 + fleck
      data.data[k + 3] = 255
    }
  c.putImageData(data, 0, 0)
  return cv
}

function mapArrow(c, x, y, rad, a, col = '#fffbe0') {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.beginPath()
  c.moveTo(rad, 0)
  c.lineTo(-rad * 0.73, -rad * 0.69)
  c.lineTo(-rad * 0.49, 0)
  c.lineTo(-rad * 0.73, rad * 0.69)
  c.closePath()
  c.fillStyle = col
  c.fill()
  c.lineJoin = 'round'
  c.lineWidth = rad * 0.21
  c.strokeStyle = '#253849'
  c.stroke()
  c.restore()
}

function atlasPath(c, path, color, stroke, weight = 1.5) {
  const p = new Path2D(path)
  if (color) {
    c.fillStyle = color
    c.fill(p)
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = weight
    c.stroke(p)
  }
}

function atlasOval(c, x, y, r, h, fill) {
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(x, y, r, h, 0, 0, TAU)
  c.fill()
}

// Draw each distinct symbol once. Even with many nearby fruit, updating the
// small map only involves blitting these stamps onto the cached relief.
const mapStamps = new Map()
function mapStamp(kind, type = 0, gold = false) {
  const key = kind + type + gold
  if (mapStamps.has(key)) return mapStamps.get(key)
  const cv = document.createElement('canvas')
  cv.width = cv.height = 72
  const c = cv.getContext('2d'),
    ink = '#37293d'
  c.scale(2, 2)
  c.lineJoin = c.lineCap = 'round'
  if (gold) atlasOval(c, 18, 18, 18, 18, '#fffaae')
  if (kind === 'animal') {
    const color = gold ? '#ffd21e' : '#ffafbc'
    const pad = 'M6 27Q6 24 13 17Q18 12 23 17L29 24Q33 34 25 33Q18 31 11 33Q6 33 6 27Z'
    atlasPath(c, pad, color, ink, 3)
    for (const [x, y] of [
      [6, 15],
      [14, 8],
      [23, 8],
      [30, 15],
    ]) {
      atlasOval(c, x, y, 5.7, 6.6, ink)
      atlasOval(c, x, y, 3.55, 4.35, color)
    }
  } else if (kind === 'fruit') {
    atlasPath(c, 'M18 11C36 3 35 33 19 33C4 35 0 5 18 11Z', gold ? '#ffcf1f' : fruits[type].color, ink, 3)
    atlasPath(c, 'M17 12Q15 1 4 3Q7 12 17 12Q30 12 29 2Q19 2 17 12Z', '#74e063', ink, 2.4)
    atlasOval(c, 13, 17, 2.8, 3.2, '#fffbe7')
  } else if (kind === 'gear') {
    atlasPath(c, 'M3 30V12Q4 5 11 5H25Q33 5 33 12V30Z', '#ffb43b', ink, 3.8)
    atlasPath(c, 'M9 8V28M27 8V28', null, '#b55d32', 4)
    atlasPath(c, 'M3 17H33', null, ink, 3.7)
    atlasPath(c, 'M14 14H22V22H14Z', '#ffffae', ink, 1.8)
  } else if (kind === 'arch') {
    const path = 'M7 30V17C7 1 29 1 29 17V30M3 30H11M25 30H33'
    atlasPath(c, path, null, '#3b3640', 8)
    atlasPath(c, path, null, type ? '#68ffe4' : '#fff4c9', 4.3)
    atlasPath(c, 'M18 1L23 7L18 13L13 7Z', type ? '#ffca50' : '#a48c6a', ink, 1.8)
  }
  if (gold) atlasPath(c, 'M28 0L30 6L36 8L30 10L28 16L26 10L20 8L26 6Z', '#ffffff', ink, 1)
  mapStamps.set(key, cv)
  return cv
}

function miniMap() {
  const cv = $('#map canvas'),
    c = cv.getContext('2d')
  if (!miniBase || dist(hero, miniBase) > 9) {
    miniBase = point(hero.x, hero.z)
    miniBase.image = relief(miniBase, 64, 160)
  }
  const k = cv.clientWidth < 80 ? 9 : 7.7
  const X = (p) => 128 + (p.x - hero.x) * k,
    Y = (p) => 128 + (p.z - hero.z) * k
  c.drawImage(miniBase.image, X(miniBase) - 32 * k, Y(miniBase) - 32 * k, 64 * k, 64 * k)
  const scenery = (props) => {
    for (const p of props) {
      const x = X(p),
        y = Y(p)
      if ((x - 128) ** 2 + (y - 128) ** 2 > 142 ** 2) continue
      if (p.kind === 'arch') c.drawImage(mapStamp('arch', 1), x - 14, y - 14, 28, 28)
      else if (!['lamp', 'crystal', 'pillar'].includes(p.kind))
        atlasOval(c, x, y, p.size * k * 1.35, p.size * k * 1.25, '#17534266')
    }
  }
  scenery(island.props)
  for (const area of chunks.values()) scenery(area.props)
  for (const p of visibleItems()) {
    const x = X(p),
      y = Y(p)
    if ((x - 128) ** 2 + (y - 128) ** 2 > 141 ** 2) continue
    const gold = p.v === 3 || !!p.gold
    const r = gold ? 16 : p.kind === 'fruit' ? 10 : p.kind === 'animal' ? 13 : 14
    c.drawImage(mapStamp(p.kind, p.kind === 'fruit' ? p.type : 0, gold), x - r, y - r, 2 * r, 2 * r)
  }
  if (state.target) {
    const a = angle(hero, state.target)
    if (dist(hero, state.target) * k > 109)
      mapArrow(c, 128 + cos(a) * 106, 128 + sin(a) * 106, 18, a, '#ffd13c')
    else {
      c.beginPath()
      c.arc(X(state.target), Y(state.target), 15, 0, TAU)
      c.strokeStyle = '#462935'
      c.lineWidth = 8
      c.stroke()
      c.strokeStyle = '#ffe068'
      c.lineWidth = 5
      c.stroke()
    }
  }
  mapArrow(c, 128, 128, 19, hero.face)
}

function mapHTML() {
  const b = biomes[surface(hero).bio]
  return (
    '<div id="atlas"><canvas aria-label="Map of the surrounding seasons. Tap to mark a place."></canvas></div>' +
    '<div id="atlasNotes"><div id="mapTrack" role="status"></div><p id="mapInfo">Tap the map to pin a place. Tap a lit arch to travel.</p>' +
    '<h3>' +
    b.name +
    '</h3><p>' +
    b.story +
    '</p></div>'
  )
}
function mapTrack() {
  const t = state.target
  $('#mapTrack').innerHTML = t
    ? '<span>' +
      t.label +
      ' · ' +
      Math.round(dist(hero, t)) +
      ' m</span><button data-do="unpin" class="secondary">Clear pin</button>'
    : ''
}

// Miniature drawings mark the vegetation and relief of each permanent season.
function vignette(c, bio, x, y, size) {
  c.save()
  c.translate(x, y)
  c.scale(size / 48, size / 48)
  const ink = '#644b38'
  const draw = (d, f, s = ink, w = 1.5) => atlasPath(c, d, f, s, w)
  atlasOval(c, 0, 10, 20, 3.6, '#653e213d')
  if (bio === 2) {
    draw('M-25 10L-12-9L0 6L11-11L25 10Z', '#799298')
    draw('M-19 11L-2-19L17 11Z', '#a5b7bc')
    draw('M-2-17L-4 0L-1 0L-3 5L2 10H15Z', '#627a91', null)
    draw('M-13 0L-2-19L9-2L3-6L0-2L-5-6Z', '#fffff8')
    draw('M-20 6L-16 0M-12 9L-8 3M5 10L1 3M14-1L19 6', null, ink, 1)
  } else if (bio === 3) {
    draw('M-24 9Q-19 4-13 9T-2 9T10 9T21 9M-14 14Q-9 10-3 14T8 14T19 14', null, '#298a9b', 2.2)
    draw('M-12 7Q-5 1-7-10Q1-2-7 9Z', '#bc7946')
    draw('M-6-10Q-19-19-24-5L-17-8L-19-1Q-9-9-6-10Q4-8 9-5Q6-15-6-10L4-17Q-5-18-6-10Z', '#4c9762')
    draw('M-6-10Q-5-19-15-19ZM-6-10Q-1-8 1 1L-5-5Z', '#8db452')
    draw('M8 6Q14 2 10-5Q17-2 13 7Z', '#c4804b')
    draw('M11-4Q4-9 3-3L11-4Q18-14 22-4L16-5L20 1Z', '#639746')
  } else if (bio === 5) {
    draw('M-22 8Q-15 6-10 9L4 8M-10 14L18 12M11 7H22', null, '#437e7e', 2)
    draw('M-12 8L-17-11M-8 8L-9-16M-6 7L-2-9', null, '#537250', 2)
    draw('M-16-7L-18-14M-9-12L-9-18M-3-5L-1-11', null, ink, 4)
    draw('M4 10Q-3 3 13 3Q27 8 12 10L8 8Z', '#77a441')
    draw('M10 6Q2 5 3-3L8 1L10-6L13 1L18-3Q17 5 10 6Z', '#f3a5bb')
  } else {
    const [leaf, sun] =
      bio === 4 ? ['#398369', '#7ba846'] : bio === 1 ? ['#cd5a35', '#f4ac46'] : ['#d47887', '#ffc5c5']
    for (const [u, v, r] of [
      [-13, 7, 0.7],
      [12, 8, 0.78],
      [0, 11, 1],
    ]) {
      c.save()
      c.translate(u, v)
      c.scale(r, r)
      draw('M-1 0V-13H2V-1L5 1H-4Z', '#906345')
      draw('M-1-8C-13-5-14-19-9-20C-10-29 3-32 6-24Q13-23 11-15Q15-9 6-8Z', leaf)
      draw('M-9-17Q-8-26-3-25Q5-28 6-21Q12-15 3-16Q1-11-9-17Z', sun, null)
      draw('M-6-11L0-8L5-13M0-8V-17', null, ink, 1.4)
      if (bio === 4) draw('M-10-13Q-10 3-6-10M7-10Q9-2 10-12', null, '#366c56', 2)
      c.restore()
    }
  }
  c.restore()
}

function compass(c, x, y, r) {
  c.save()
  c.translate(x, y)
  c.scale(r / 22, r / 22)
  atlasOval(c, 0, 0, 17, 17, '#fff3cfba')
  c.lineWidth = 1.25
  c.strokeStyle = '#77553e'
  c.stroke()
  for (let i = 0; i < 8; i++) {
    c.save()
    if (i % 2) c.scale(0.56, 0.56)
    atlasPath(c, 'M-4 0L0-22L4 0Z', i === 0 ? '#d4533e' : '#f9d789', '#594333', 1.25)
    atlasPath(c, 'M0 0L0-21L3 0Z', '#5b4135')
    c.restore()
    c.rotate(TAU / 8)
  }
  atlasOval(c, 0, 0, 4, 4, '#694631')
  atlasOval(c, 0, 0, 2.3, 2.3, '#ffec9c')
  c.restore()
}

// Keep the paper and terrain cached while changing the pin.
function chartPaper(box, w, h, center, k) {
  const paper = document.createElement('canvas')
  paper.width = w * 2
  paper.height = h * 2
  const c = paper.getContext('2d'),
    cell = SPAN * k
  c.scale(2, 2)
  c.drawImage(relief(center, w / k, 416, true, Math.round((416 * h) / w)), 0, 0, w, h)
  c.lineJoin = c.lineCap = 'round'
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const bio = region(center.x / SPAN + i, center.z / SPAN + j)
      const x = w / 2 + cell * i,
        y = h / 2 + cell * j
      vignette(c, bio, x - cell * 0.22, y + cell * 0.27, Math.min(51, cell * 0.34))
    }
  // Opposing shaded edges on either side of the folded paper.
  for (let axis = 0; axis < 2; axis++) {
    const length = axis ? h : w
    for (const f of axis ? [0.5] : [1 / 3, 2 / 3]) {
      const mid = length * f,
        d = length * 0.041
      const fold = axis
        ? c.createLinearGradient(0, mid - d, 0, mid + d)
        : c.createLinearGradient(mid - d, 0, mid + d, 0)
      fold.addColorStop(0, '#61412800')
      fold.addColorStop(0.47, '#66412427')
      fold.addColorStop(0.52, '#fffde049')
      fold.addColorStop(1, '#fffae600')
      c.fillStyle = fold
      c.fillRect(0, 0, w, h)
    }
  }
  c.strokeStyle = '#6b472b8c'
  c.lineWidth = 1.4
  c.strokeRect(5, 5, w - 10, h - 10)
  c.strokeStyle = '#fff3c199'
  c.lineWidth = 1
  c.strokeRect(7, 7, w - 14, h - 14)
  const r = clamp(cell * 0.128, 12, 23)
  compass(c, w - r - 10, h - r - 10, r)
  box.paper = paper
  return paper
}

function drawMap() {
  const box = $('#atlas'),
    cv = $('#atlas canvas'),
    c = cv.getContext('2d')
  const active = document.activeElement?.dataset.arch
  for (const el of box.querySelectorAll('button')) el.remove()
  const w = cv.clientWidth,
    h = cv.clientHeight
  cv.width = w * 2
  cv.height = h * 2
  c.scale(2, 2)
  const cx = Math.round(hero.x / SPAN),
    cz = Math.round(hero.z / SPAN)
  const center = centerOf(Math.abs(cx) <= 1 ? 0 : cx, Math.abs(cz) <= 1 ? 0 : cz)
  const short = Math.min(w, h),
    cell = Math.min(short / 3.24, (short - 26) / 3),
    k = cell / SPAN
  const X = (p) => w / 2 + (p.x - center.x) * k,
    Y = (p) => h / 2 + (p.z - center.z) * k
  const paper = box.paper
  c.drawImage(
    paper && paper.width === cv.width && paper.height === cv.height
      ? paper
      : chartPaper(box, w, h, center, k),
    0,
    0,
    w,
    h,
  )
  const hx = X(hero),
    hy = Y(hero),
    t = state.target
  const tx = t && clamp(X(t), 13, w - 13),
    ty = t && clamp(Y(t), 8, h - 8)
  if (t) {
    c.beginPath()
    c.setLineDash([6, 5])
    c.strokeStyle = '#8c402d'
    c.lineWidth = 2
    c.moveTo(hx, hy)
    c.lineTo(tx, ty)
    c.stroke()
    c.setLineDash([])
  }
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  const font = clamp(cell * 0.107, 11.5, 16)
  c.font = '700 ' + font + 'px Georgia, serif'
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const a = center.x / SPAN + i,
        b = center.z / SPAN + j,
        id = keyOf(a, b)
      const p = centerOf(a, b),
        x = X(p),
        y = Y(p)
      const title = biomes[region(a, b)].name,
        lit = state.arches.includes(id)
      const r = lit ? clamp(cell * 0.147, 13, 16) : 10
      if (lit) {
        atlasOval(c, x, y, r + 2, r + 2, '#64452f')
        atlasOval(c, x, y, r + 1, r + 1, '#ffda79')
        atlasOval(c, x, y, r - 1, r - 1, '#23575a')
        const button = document.createElement('button')
        button.style.left = (x / w) * 100 + '%'
        button.style.top = (y / h) * 100 + '%'
        button.dataset.arch = id
        button.setAttribute('aria-label', 'Travel to ' + title + ' arch')
        button.onclick = () => {
          closePanel()
          recall(p)
        }
        box.append(button)
        if (active === id) button.focus({ preventScroll: true })
      }
      c.drawImage(mapStamp('arch', +lit), x - r, y - r, 2 * r, 2 * r)
      const width = cell * 0.93,
        split = c.measureText(title).width > width * 1.14
      const lines = split ? title.split(' ') : [title]
      const top = y - Math.max(r + font * 0.93, cell * 0.204) - (lines.length - 1) * font
      const near = (u, v) => Math.abs(x - u) < cell * 0.5 && v > top - 14 && v < y - r + 4
      const labelY = near(hx, hy) || (t && near(tx, ty - 10)) ? y + r + font * 0.96 : top
      lines.forEach((s, n) => {
        const v = labelY + n * font
        c.lineWidth = 3.6
        c.strokeStyle = '#fff3ce'
        c.strokeText(s, x, v, width)
        c.fillStyle = '#41332c'
        c.fillText(s, x, v, width)
      })
    }
  if (t) {
    c.save()
    c.translate(tx, ty)
    if (ty < 23) c.scale(1, -1)
    atlasPath(c, 'M0 1C-5-5-11-9-8-15C-4-23 6-22 8-15C11-9 5-5 0 1Z', '#ee653f', '#673b2c', 1.9)
    atlasOval(c, 0, -12, 3, 3, '#fff3bc')
    c.restore()
  }
  // Draw the player last, including on top of a travel arch.
  const rad = clamp(cell * 0.08, 8.5, 11)
  atlasOval(c, hx, hy, rad + 1.5, rad + 1.5, '#fff3c9')
  mapArrow(c, hx, hy, rad, hero.face, '#ff6536')
  cv.onclick = (e) => {
    const rect = cv.getBoundingClientRect()
    const p = point(
      center.x + (((e.clientX - rect.left) / rect.width - 0.5) * w) / k,
      center.z + (((e.clientY - rect.top) / rect.height - 0.5) * h) / k,
    )
    pointTo(p, biomes[surface(p).bio].name, 'pin')
    drawMap()
    save()
  }
  mapTrack()
  if ((center.x || center.z) && !$('#homeLink')) {
    const home = document.createElement('button')
    home.id = 'homeLink'
    home.textContent = 'Return to Bloomveil Grove'
    home.onclick = () => {
      closePanel()
      recall(origin)
    }
    $('#mapInfo').after(home)
  }
}
