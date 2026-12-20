'use strict'

// The valley is a set of wide painted backdrops. Their detail is seeded once,
// so running, jumping and turning back never regenerate the skyline.
function createVista(canvas, seed) {
  const screen = canvas.getContext('2d', { alpha: false })
  const rand = random(seed ^ 0x15983)
  const between = (lo, hi) => lo + (hi - lo) * rand()
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const flags = [],
    falls = [],
    windows = []
  function poly(c, color, ...points) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.closePath()
    c.fill()
  }
  function box(c, color, x, y, w, h) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function gradient(c, y, end, ...colors) {
    const grad = c.createLinearGradient(0, y, 0, end)
    colors.forEach((s, i) => grad.addColorStop(i / (colors.length - 1), s))
    return grad
  }
  function haze(c, start, end, w, color) {
    box(c, gradient(c, start, end, color + '00', color), 0, start, w, end - start)
  }
  function layer(width, top, bottom, paint) {
    const img = document.createElement('canvas')
    img.width = width
    img.height = bottom - top
    const c = img.getContext('2d')
    c.translate(0, -top)
    paint(c, width, bottom)
    return { img, top }
  }

  function clouds(c, w) {
    for (let i = 0; i < 36; i++) {
      const x = rand() * w
      const y = between(-580, -82)
      const sx = between(0.35, 1.48)
      const sy = sx * between(0.25, 1.05)
      for (let shift = -w; shift <= w; shift += w) {
        c.save()
        c.translate(x + shift, y)
        c.scale(sx, sy)
        c.globalAlpha = 0.57
        poly(
          c,
          '#fffeeb',
          -141,
          0,
          -73,
          -5,
          -53,
          -15,
          -33,
          -14,
          -9,
          -34,
          20,
          -37,
          46,
          -23,
          55,
          -12,
          72,
          -14,
          89,
          -4,
          134,
          1,
          52,
          4,
        )
        poly(c, '#fff0d6', -120, 0, -42, -4, -26, -1, 9, -7, 42, -1, 93, 2, 19, 13)
        poly(c, '#ffffed', 75, 12, 141, 7, 182, 11)
        poly(c, '#ffffff', -180, -10, -85, -14, -63, -11)
        c.restore()
      }
    }
  }

  function pine(c, x, y, h, light, dark) {
    const r = h * 0.23
    for (let i = 0; i < 3; i++) {
      const a = i * 0.24
      const b = r * (1 - 0.24 * i)
      const top = y - h * (0.53 + 0.235 * i)
      const base = y - a * h
      poly(c, light, x - b, base, x, top, x + b, base, x, base + h * 0.064)
      poly(c, dark, x - b * 0.25, base, x, top, x + b, base, x, base + h * 0.064)
    }
  }

  function peaks(c, w, bottom) {
    for (let i = 0; i <= 20; i++) {
      const x = (i * w) / 20
      const y = i === 0 || i === 20 ? -94 : between(-262, -108)
      const z = y + between(52, 114)
      poly(c, '#b0dee2', x - 261, 120, x - 56, z - 10, x, y, x + 224, 120)
      poly(c, '#82bfd6', x + 9, z, x, y, x + 224, 120, x - 76, 120)
      poly(c, '#a3cfdf', x, y, x + 96, z + 36, x + 98, 97)
      poly(
        c,
        '#fffbea',
        x - 56,
        z - 10,
        x,
        y,
        x + 47,
        z - 18,
        x + 18,
        z - 34,
        x + 6,
        z,
        x - 9,
        z - 24,
        x - 45,
        z + 17,
        x - 34,
        z - 24,
      )
      poly(c, '#d7e9ef', x, y, x + 57, z - 1, x + 18, z - 34, x + 6, z)
    }
    haze(c, -205, 38, w, '#ffefce')
    for (let i = -1; i < w / 60 + 2; i++) {
      const x = i * 60,
        y = between(-99, -15)
      poly(c, '#7ab8c6', x - 109, 119, x, y, x + 31, y + 3, x + 110, 119)
      poly(c, '#599fb6', x - 33, 119, x + 31, y + 3, x + 110, 119)
      for (let j = -5; j < 11; j++) {
        pine(c, x + 5 * j, y + 7 + Math.max(0, -j * 8, j * 8 - 52), between(10, 31), '#7ab8c6', '#72b1c0')
      }
    }
    haze(c, -87, 100, w, '#c6e8df')
    box(c, '#c6e8df', 0, 100, w, bottom - 100)
  }

  function tower(c, x, foot, w, height, conic, flag) {
    const y = foot - height
    const l = x - w / 2
    const roof = y - conic
    box(c, '#eee3cb', l, y, w, height)
    box(c, '#ffeecb', l, y, w * 0.18, height)
    box(c, '#a7b0ce', x - w * 0.06, y, w * 0.56, height)
    box(c, '#8799bc', x + w * 0.24, y, w * 0.26, height)
    for (let i = 0; i < height - 12; i += 0.9 * w) {
      const a = y + 2 + i
      box(c, '#8a96ad', l - 1, a, w + 2, 3)
      box(c, '#fff3cb', l - 1, a - 1, 0.68 * w, 2)
      for (const q of [-0.28, 0.08, 0.32]) {
        const k = x + w * q
        const b = a + w * 0.3
        const d = w * 0.06
        poly(c, '#5b7399', k - d, b, k, b - 2 * d, k + d, b, k + d, b + 4 * d, k - d, b + 4 * d)
        if (q > 0) {
          box(c, '#fff8b6', k - d * 0.8, b, d, 4 * d)
          if (w >= 28 && q > 0.1 && i === 0) windows.push({ x: k, y: b, w: d })
        }
      }
    }
    const r = w * 0.66
    if (conic > 0) {
      poly(c, '#5997b0', x - r, y, x, roof, x + r, y, x + 4, y + 5)
      poly(c, '#526b97', x - r * 0.18, y + 4, x, roof, x + r, y, x + 4, y + 5)
      poly(c, '#92d8d1', x - r, y, x, roof, x - 0.6 * r, y + 1)
      poly(c, '#face84', x - r, y - 1, x + 4, y + 3, x + r, y, x + 4, y + 6, x - r, y + 1)
      if (w >= 25) {
        for (const j of [0.23, 0.4]) {
          const d = r * j
          const k = roof + j * conic
          poly(c, '#7ac2c1', x - d - 2, k, x, k - 13, x + d + 2, k, x, k + 1)
          poly(c, '#606598', x - 2, k, x, k - 13, x + d + 2, k, x, k + 1)
        }
      }
      poly(c, '#ffcd70', x - 3, roof, x, roof - 7, x + 3, roof, x, roof + 4)
    } else {
      for (let i = 0; i < 5; i++) {
        box(c, i < 2 ? '#f2e7cb' : '#9aafca', l + (i * w) / 4.5, y - 5, w / 9, 6)
      }
    }
    if (flag) {
      box(c, '#786997', x - 0.75, roof - 19, 1.5, 19)
      flags.push({ x, y: roof - 18, w: 0.7 * w + 13 })
    }
  }

  function keep(c, x, type) {
    // Distant wings, central bell tower, then overlapping gatehouses.
    const spire = type === 1 ? 0.46 : type === 2 ? 1.4 : 1
    for (const s of [-1, 1]) {
      tower(c, x + 116 * s, 9, 23, between(39, 68), 49 * spire, s < 0)
      tower(c, x + 77 * s, 5, 32, between(88, 125), 55 * spire, s > 0)
      tower(c, x + 44 * s, -41, 22, between(79, 110), 43 * spire, false)
    }
    tower(c, x + (type === 1 ? 33 : -9), 2, 46, 159, 87 * spire, true)
    if (type === 1) tower(c, x - 23, 6, 43, 159, 53, true)
    for (let i = -3; i <= 3; i++) {
      const y = 81 - 12 * Math.abs(i)
      tower(c, x + i * 26, 6, 34, y, 0, false)
    }
    for (const s of [-1, 1]) {
      tower(c, x + 52 * s, 4, 30, between(74, 103), 51 * spire, false)
      tower(c, x + 91 * s, 9, 24, 58, 31, false)
    }
    tower(c, x, 12, 46, 72, 0, false)
    poly(c, '#59688d', x - 11, 6, x - 11, -25, x, -37, x + 11, -25, x + 11, 6)
    poly(c, '#ffdc9d', x - 6, -45, x, -55, x + 6, -45, x, -37)
    poly(c, '#40b8b8', x - 3, -45, x, -51, x + 3, -45, x, -40)
    for (let i = -5; i <= 5; i++) {
      const a = x + i * 27
      if (i !== 0) pine(c, a, 17, between(22, 56), '#71b5a2', '#5298a2')
    }
  }

  function bridge(c, w) {
    const span = 120
    box(c, '#8a9eb3', 0, 25, w, 18)
    box(c, '#d5d9c8', 0, 26, w, 4)
    for (let x = 0; x <= w; x += span) {
      for (let i = 0; i < 10; i++) box(c, '#95aabe', x + i * 12, 21, 7, 5)
      for (let s of [-1, 1]) {
        c.save()
        c.translate(x, 41)
        c.scale(s, 1)
        poly(c, '#788daa', 0, 0, 61, 0, 42, 7, 27, 21, 18, 38, 13, 61, 10, 204, 0, 204)
        poly(c, '#abb6b8', 7, 0, 56, 0, 36, 5, 21, 21, 11, 47)
        c.restore()
      }
      box(c, '#a6babb', x - 9, 41, 8, 177)
      box(c, '#7d93ad', x - 13, 29, 26, 12)
      box(c, '#edddb2', x - 13, 29, 26, 3)
      if (x % 1200 === 240) tower(c, x, 26, 22, 38, 33, true)
    }
  }

  function bluff(c, x, base, r) {
    const n = Math.round(r / 15)
    for (let i = -n; i <= n; i++) {
      const p = x + (i * r) / n + between(-6, 6)
      const y = base + (i / n) ** 2 * 62 + between(-8, 8)
      const color = pick(['#4e849e', '#648eac', '#6182a1'])
      poly(c, color, p - 17, y, p + 9, y - 6, p + 22, y + 18, p + 29, 420, p - 18, 420)
      poly(c, '#7aa9b2', p - 17, y, p + 7, y, p + 10, y + 21, p - 16, y + between(42, 156))
      poly(c, '#91bdc0', p - 17, y, p + 7, y, p - 12, y + between(19, 51))
      poly(c, '#549f97', p - 19, y + 5, p - 3, y - 18, p + 13, y - 12, p + 22, y + 19)
      if (rand() > 0.44) pine(c, p, y, between(16, 54), '#76baa2', '#509d9d')
    }
  }
  function waterfall(c, x, y, w) {
    box(c, '#77dbdd', x, y, w, 330)
    box(c, '#d4fff0', x, y, w, 6)
    box(c, '#a2f5ee', x + 1, y + 4, w * 0.3, 330)
    box(c, '#c8f8e9', x + w * 0.68, y + 2, w * 0.09, 330)
    box(c, '#96e9f4', x + w + 3, y + 7, 3, 330)
    falls.push({ x, y, w })
  }
  function castles(c, w, bottom) {
    bridge(c, w)
    for (let i = 0; i < 3; i++) {
      const x = 600 + i * 1200
      keep(c, x, i)
      bluff(c, x, 10, 187)
      waterfall(c, x - 119, 39, 19)
      waterfall(c, x + 54, 15, 29)
      waterfall(c, x + 92, 24, 10)
      bluff(c, x + 381, 24, 84)
      tower(c, x + 372, 26, 28, between(44, 120), 57, true)
    }
    c.globalCompositeOperation = 'source-atop'
    box(c, gradient(c, -162, 108, '#eafeef00', '#f8ece322', '#b6f0f15e'), 0, -162, w, 390)
    c.globalCompositeOperation = 'source-over'
    haze(c, 85, 235, w, '#ace0df')
    box(c, '#ace0df', 0, 235, w, bottom - 235)
  }

  function grove(c, w, bottom) {
    for (let row = 0; row < 2; row++) {
      const light = row ? '#4b9d91' : '#77b4a3'
      const dark = row ? '#397b8d' : '#5296a0'
      for (let i = -3; i < w / 20 + 3; i++) {
        const x = i * 20 + between(-9, 9)
        const a = (x / w) * TAU
        const y = 181 + 87 * row + 40 * cos(a * 3) + 32 * sin(7 * a + row * 2)
        box(c, dark, x - 22, y, 44, bottom - y)
        pine(c, x, y + 13, between(61, 110) * (1 + row * 0.38), light, dark)
      }
      haze(c, 54 + 45 * row, row ? bottom : 288, w, row ? '#386682' : '#a9dfd0')
      if (!row) box(c, '#a9dfd0', 0, 288, w, bottom - 288)
    }
  }

  const cloudBank = layer(2400, -680, 0, clouds)
  const mountains = layer(2400, -286, 260, peaks)
  const citadel = layer(3600, -340, 305, castles)
  const trees = layer(2400, -130, 500, grove)
  const stars = Array.from({ length: 77 }, () => [rand(), rand(), rand()])

  function birds(c, phase, y, size, time) {
    for (let i = 0; i < 7; i++) {
      const x = phase - i * size * 2.4
      const a = y + size * (i % 2 ? i : -i * 0.6) + sin(time * 1.7 + i) * 3
      const wing = (0.25 + 0.53 * sin(time * 5 + i * 4)) * size
      poly(
        c,
        '#527d91bb',
        x - size,
        a - wing,
        x - size * 0.4,
        a - wing * 0.8 - 1,
        x,
        a - 1,
        x + size * 0.4,
        a - wing * 0.8 - 1,
        x + size,
        a - wing,
        x,
        a + 2,
      )
    }
  }

  function windyDay(c, xOffset, time, half, night) {
    for (const { x, y, w } of flags) {
      if (Math.abs(x + xOffset) > half + w) continue
      const wave = 3 * sin(time * 4 + x)
      poly(
        c,
        '#db5570',
        x,
        y,
        x + w * 0.45,
        y - wave,
        x + w,
        y + wave,
        x + 0.75 * w,
        y + 6 + wave,
        x + w,
        y + 11 + wave,
        x + w * 0.45,
        y + 11 - wave,
        x,
        y + 11,
      )
      poly(c, '#ffde8d', x + 1, y, x + 8, y + 5, x + 1, y + 10)
    }
    for (const { x, y, w } of falls) {
      if (Math.abs(x + xOffset) > half + w) continue
      for (let i = 1; i < 8; i++) {
        const phase = (time * (i * 5 + 117) + x + 43 * i) % 152
        c.globalAlpha = 0.6 * (1 - phase / 152)
        box(c, '#efffff', x + (i * w) / 9, y + phase, 1.7, i * 2.8)
      }
    }
    if (night > 0) {
      c.globalAlpha = night
      for (const { x, y, w } of windows) {
        if (Math.abs(x + xOffset) > half) continue
        box(c, '#ffcb5444', x - w * 2, y - w * 0.8, w * 4, w * 6)
        box(c, '#fffcd9', x - w * 0.8, y, w * 1.6, w * 4)
      }
    }
    c.globalAlpha = 1
  }

  // One palette per season. A transparent wash ties the distant painted planes
  // together while the world transitions continuously between neighbouring skies.
  const seasons = [
    [0x2fbada, 0xaaf2ee, 0xfff1be, 0x96edee, 0.08],
    [0x657bcb, 0xffbf94, 0xffdf8f, 0xff9574, 0.28],
    [0x41469c, 0xb9afff, 0xffd5ec, 0x7569d7, 0.39],
    [0x2babc2, 0xffebad, 0xffefb7, 0xffc253, 0.19],
    [0x103554, 0x228d97, 0x77dfc8, 0x094767, 0.56],
    [0x837ad1, 0xffbdd5, 0xffe6aa, 0xffb8cd, 0.28],
  ]
  function skyColor(zone, index, alpha = 1) {
    const a = Math.floor(zone)
    const rgb = [16, 8, 0].map((shift) => {
      const u = (seasons[a][index] >> shift) & 255
      const v = (seasons[Math.ceil(zone)][index] >> shift) & 255
      return Math.round(u + (v - u) * (zone - a))
    })
    return 'rgba(' + rgb.join(',') + ',' + alpha + ')'
  }

  return function draw(camX, camY, scale, time, zone = 0) {
    const c = screen
    const unit = clamp(scale / 56, canvas.clientHeight / 1380, canvas.clientHeight / 664)
    const w = canvas.clientWidth / unit,
      h = canvas.clientHeight / unit
    const half = w / 2
    const dx = (camX - 4.5) * 56,
      dy = Math.tanh((camY - 3) / 12)
    const center = 0.49 * h
    c.setTransform(canvas.width / w, 0, 0, canvas.height / h, canvas.width / 2, canvas.height * 0.49)
    zone = clamp(zone, 0, seasons.length - 1)
    box(
      c,
      gradient(c, -center, 15, skyColor(zone, 0), skyColor(zone, 1), skyColor(zone, 2)),
      -half - 1,
      -center - 1,
      w + 2,
      h + 2,
    )

    const sx = -w * 0.2 - dx * 0.006,
      sy = -0.294 * h
    const night = clamp(1 - Math.abs(zone - 2)) * 0.6 + clamp(1 - Math.abs(zone - 4))
    const crown = clamp(zone - 4)
    if (night) {
      for (const [u, v, r] of stars) {
        c.globalAlpha = night * (0.63 + 0.35 * sin(time * 2 + r * TAU))
        const x = w * (u - 0.5),
          y = -center + v * h * 0.28
        const a = 1 + r * 2
        poly(c, '#fff4c4', x - a, y, x, y - a, x + a, y, x, y + a)
      }
      c.globalAlpha = 1
    }
    const sun = c.createRadialGradient(sx, sy, 21, sx, sy, 228)
    sun.addColorStop(0, '#ffffed')
    sun.addColorStop(0.28, 'rgba(255,254,196,' + (0.67 - night * 0.56) + ')')
    sun.addColorStop(1, '#fffbbc00')
    box(c, sun, sx - 229, sy - 229, 458, 458)
    c.fillStyle = '#ffffed'
    c.beginPath()
    c.arc(sx, sy, 36, 0, TAU)
    c.fill()

    function roll({ img, top }, offset, y, animated = false) {
      // Pixel-round the shared edges to avoid a hairline at a strip boundary.
      const s = canvas.width / w
      const first = offset - Math.ceil((offset + half) / img.width) * img.width
      for (let i = first; i < half; i += img.width) {
        const x = Math.round((i + half) * s) / s - half
        const end = Math.round((i + img.width + half) * s) / s - half
        c.drawImage(img, x, y + top, end - x, img.height)
        if (animated) {
          c.save()
          c.translate(x, y)
          windyDay(c, x, time, half, night)
          c.restore()
        }
      }
    }
    c.globalAlpha = 1 - night * 0.62
    roll(cloudBank, -dx * 0.026 + time * 5, dy * 16)
    c.globalAlpha = 1
    roll(mountains, -dx * 0.079, dy * 43 + 34)
    birds(c, ((time * 39 + 0.44 * w) % (w + 150)) - half - dx * 0.01, -193 + dy * 50, 7, time)
    const high = Math.min(115, Math.max(0, h - 820) * 0.28)
    roll(citadel, -600 + w * 0.051 - dx * 0.21, dy * 60 - high, true)
    const treeY = dy * 119 + 11
    box(c, '#386682', -half - 1, treeY + 496, w + 2, h)
    roll(trees, -dx * 0.45, treeY)
    const tint = seasons[Math.floor(zone)][4]
    const opacity = tint + (seasons[Math.ceil(zone)][4] - tint) * (zone % 1)
    box(c, gradient(c, -0.31 * h, 45, skyColor(zone, 3, 0), skyColor(zone, 3, opacity)), -half, -center, w, h)
    if (crown) {
      c.globalAlpha = crown
      box(c, gradient(c, 0, 255, '#fffad900', '#ffedca'), -half, 0, w, 0.54 * h)
      c.globalAlpha = 0.74 * crown
      roll(cloudBank, -dx * 0.33 + time * 12, 663 + dy * 94)
      c.globalAlpha = 1
    }
  }
}
