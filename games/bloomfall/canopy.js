'use strict'

// Separate painted layers in front of the castle. The wood, leaves and
// flowers are drawn once, then the hanging pieces swing from their stems.
function createCanopy(seed) {
  const rand = random(seed ^ 0x7f37c)
  const choose = (list) => list[Math.floor(rand() * list.length)]
  const jade = [
    ['#163942', '#225454'],
    ['#1e5052', '#367363'],
    ['#17394c', '#29605b'],
  ]
  const sage = [
    ['#256357', '#619362'],
    ['#43755b', '#87af67'],
    ['#28574d', '#4b8867'],
  ]
  const roses = [
    ['#a94461', '#ee7787'],
    ['#cb6079', '#ffa596'],
    ['#e59781', '#ffdaa0'],
  ]
  const lit = ['#b86855', '#ffc066']
  const bark = ['#30283e', '#533748']

  function stamp(w, h, draw) {
    const image = document.createElement('canvas')
    image.width = w
    image.height = h
    draw(image.getContext('2d'))
    return image
  }
  function poly(c, color, ...points) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(points[0], points[1])
    for (let k = 2; k < points.length; k += 2) c.lineTo(points[k], points[k + 1])
    c.closePath()
    c.fill()
  }
  function blade(c, x, y, angle, len, w, [dark, light]) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    poly(c, dark, 0, 0, -w, len * 0.36, -w * 0.65, len * 0.72, 0, len, w, len * 0.57, w * 0.72, len * 0.28)
    poly(c, light, 0, 0, -w, len * 0.36, -w * 0.65, len * 0.72, 0, len, -w * 0.19, len * 0.46)
    c.restore()
  }
  function stem(c, x, y, u, v, r, s, tones = bark) {
    const angle = Math.atan2(x - u, v - y)
    const len = Math.hypot(u - x, v - y)
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    poly(c, tones[0], -r, -r * 0.4, r, -r * 0.4, s, len + s * 0.5, -s, len + s * 0.5)
    poly(c, tones[1], r * 0.29, 0, r, -r * 0.4, s, len, s * 0.55, len)
    c.restore()
  }
  function bloom(c, x, y, r) {
    for (let k = 0; k < 5; k++) blade(c, x, y, ((k + 0.37) * TAU) / 5, r, r * 0.39, choose(roses))
    blade(c, x, y - r * 0.33, 0, r * 0.73, r * 0.4, ['#ffc255', '#fff4ba'])
  }
  function spray(c, x, y, size, angle, colors) {
    for (let k = -2; k <= 2; k++)
      blade(
        c,
        x,
        y,
        angle + k * 0.57 + rand() * 0.28,
        size * (0.58 + rand() * 0.47),
        size * (0.15 + rand() * 0.13),
        choose(colors),
      )
  }

  const branches = [0, 1, 2].map((n) =>
    stamp(576, 340, (c) => {
      // The branch socket is at (112,142) so the fork is still attached
      // to the top edge of the view when the camera follows a high jump.
      c.translate(112, 142)
      for (let i = 0; i < 19; i++) spray(c, rand() * 340 - 51, -32 + rand() * 53, 74, 0, jade)
      stem(c, 0, -169, -13, 70, 69, 38)
      stem(c, -13, 61, 73, 112, 41, 27)
      stem(c, 73, 112, 189, 62, 29, 22)
      stem(c, 189, 62, 324, 74, 22, 10)
      stem(c, 324, 74, 407, 20, 10, 1)
      stem(c, 89, 109, 120, 12, 17, 9)
      stem(c, 120, 12, 74, -97, 9, 3)
      stem(c, 252, 67, 292, -55, 13, 2)
      stem(c, 210, 65, 283, 117, 10, 5)
      stem(c, 283, 117, 379, 102, 5, 1)
      for (let i = 0; i < 22; i++) {
        const x = rand() * 379 - 24
        const y = x < 153 ? 52 + rand() * 38 : 17 + rand() * 35
        spray(c, x, y, 37 + rand() * 42, rand() - 0.84, choose([jade, jade, sage]))
      }
      for (const [x, y] of [
        [-16, 86],
        [78, 112],
        [173, 65],
        [317, 73],
        [370, 103],
        [395, 31],
      ]) {
        spray(c, x, y, 35 + rand() * 20, -0.77, choose([jade, sage]))
        if (rand() < 0.67) bloom(c, x + 3, y, 10 + rand() * 8)
      }
      spray(c, -41, 54, 51, 0.55, jade)
      spray(c, -31, 78, 43, 0.54, sage)
      if (n === 0) bloom(c, 121, 96, 23)
    }),
  )
  const vines = [170, 252, 385, 525, 890, 1360].map((length) =>
    stamp(100, length + 68, (c) => {
      const turns = rand() * TAU
      let x = 50
      for (let i = 0; i < length; i += 19) {
        const u = 50 + sin(turns + i * 0.05) * 9
        stem(c, x, i, u, i + 19, 2.1, 2.1, jade[0])
        const side = i % 2 ? 1 : -1
        if (i < length - 48) {
          blade(c, x, i, 0.74 * side, 26 + rand() * 20, 10 + rand() * 3, choose(sage))
          if (rand() < 0.24) bloom(c, x - side * 14, i + 16, 9)
        } else {
          blade(c, x, i, -0.39 * side, 27, 10, choose(roses))
        }
        x = u
      }
      blade(c, x, length + 14, 0, 23, 9, choose(roses))
      blade(c, x, length + 44, 0, 11, 5, lit)
    }),
  )
  const lantern = stamp(208, 224, (c) => {
    c.translate(104, 100)
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, 103)
    glow.addColorStop(0, '#fff380')
    glow.addColorStop(0.4, '#ffb03d78')
    glow.addColorStop(1, '#ff863500')
    c.fillStyle = glow
    c.fillRect(-104, -100, 208, 204)
    stem(c, 0, 24, 0, 69, 1.3, 1.3, lit)
    blade(c, 0, 56, 0, 28, 8, lit)
    poly(c, bark[0], -27, -18, 0, -42, 27, -18, 17, -16, 13, 15, 19, 19, 0, 34, -19, 19, -13, 15, -17, -16)
    poly(c, '#4e6770', -27, -18, 0, -42, -6, -19)
    poly(c, '#de8851', -23, -20, 23, -20, 17, -15, -17, -15)
    poly(c, '#ffb33f', -16, -14, 16, -14, 12, 15, -12, 15)
    poly(c, '#fff6a4', -9, -14, 9, -14, 6, 15, -6, 15)
    blade(c, 0, -17, 0, 34, 6, ['#fff9cf', '#fff'])
    blade(c, 0, 22, 0, 14, 6, lit)
  })
  const ferns = [0, 1, 2].map(() =>
    stamp(530, 250, (c) => {
      for (let i = 0; i < 11; i++) {
        const x = 90 + rand() * 350,
          u = x + rand() * 150 - 77,
          v = 35 + rand() * 127
        stem(c, x, 245, u, v, 5, 1, jade[0])
        for (let j = 1; j <= 7; j++) {
          const px = x + ((u - x) * j) / 7,
            py = 245 + ((v - 245) * j) / 7
          blade(c, px, py, (j % 2 ? 1 : -1) * 2.12, 76 - j * 6, 17 - j, j < 6 ? choose(jade) : choose(sage))
        }
        if (i % 3 === 0) bloom(c, u, v, 9 + rand() * 8)
      }
      for (let i = 0; i < 12; i++)
        spray(c, rand() * 329 + 100, 223 + rand() * 26, 70 + rand() * 39, Math.PI, jade)
    }),
  )
  const mask = stamp(192, 192, (c) => {
    const feather = c.createRadialGradient(96, 96, 0, 96, 96, 96)
    feather.addColorStop(0, '#000')
    feather.addColorStop(0.43, '#000')
    feather.addColorStop(0.64, '#000b')
    feather.addColorStop(1, '#0000')
    c.fillStyle = feather
    c.fillRect(0, 0, 192, 192)
  })

  function hang(i, x, y, phase) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(0.047 * sin(phase) + 0.013 * sin(phase * 1.77))
    if (i < 0) {
      ctx.fillStyle = bark[0]
      ctx.fillRect(-1.7, -8, 3.4, 125)
      ctx.drawImage(lantern, -104, 40)
    } else ctx.drawImage(vines[i], -50, -4)
    ctx.restore()
  }
  function clearSight(x, y, w, h, opacity) {
    const p = project(x, y),
      rx = w * scale,
      ry = h * scale
    if (p.x < -rx || p.x > width + rx || p.y < -ry || p.y > height + ry) return
    ctx.globalAlpha = opacity
    ctx.drawImage(mask, p.x - rx, p.y - ry, 2 * rx, 2 * ry)
  }
  return function draw(dt, t) {
    ctx.save()
    const size = Math.min(scale / 64, width / 1170)
    const origin = (cam.x - 3.72) * scale
    const lift = sin((cam.y - 2.75) * 0.36)
    const tall = clamp((height / width - 0.77) * 1.4)
    const long = height / size > 1940 ? 5 : height / size > 1220 ? 4 : 3
    // Foreground repeats independently of terrain boundaries. A long
    // drooping tendril occasionally crosses the walking plane.
    const spacing = Math.min(width, 1600 * size)
    const center = width * 0.5 - origin * 1.21
    const lo = Math.floor((-520 * size - center) / spacing)
    const hi = Math.ceil((width + 520 * size - center) / spacing)
    for (let j = lo; j <= hi; j++) {
      const n = Math.abs(j) % 3
      const sign = j % 2 ? -1 : 1
      const x = center + (j - 0.5) * spacing
      const phase = t * 1.36 + j * 3.13
      ctx.save()
      ctx.translate(x, ((n === 1 ? 13 : -39) + lift * 59 + tall * 41) * size)
      ctx.scale(sign * size, size)
      hang(j === 1 ? 1 : j === 0 ? 3 : long, 77, 112, phase)
      hang(n === 1 ? -1 : n === 0 ? 1 : 2, 292 - 118 * tall, 106 - 37 * tall, phase + 1.6)
      if (!tall || Math.abs(j) > 1) hang(0, 365, 102, phase + 3.1)
      ctx.drawImage(branches[n], -112, -142)
      ctx.restore()
    }
    const stride = Math.min(800 * size, width * 0.44)
    const base = width * 0.5 - origin * 1.36
    for (let i = Math.floor(-base / stride); i <= Math.ceil((width - base) / stride); i++) {
      const x = base + i * stride
      if (i === 0) continue
      ctx.save()
      ctx.translate(x, height + Math.max(3, 37 + 36 * lift + sin(i * 2.15) * 39) * size)
      ctx.scale(size * (1 + tall * 0.35), size * (1 + tall * 0.57))
      ctx.rotate(sin(t * 1.25 + i) * 0.04)
      ctx.drawImage(ferns[Math.abs(i) % 3], -265, -250)
      ctx.restore()
    }

    // The overlay is still empty except for the wood and foliage. A
    // feathered window follows each interaction, even through the swing.
    ctx.globalCompositeOperation = 'destination-out'
    if (tall) {
      ctx.globalAlpha = 0.79 * tall
      ctx.drawImage(mask, width * 0.1, 45, width * 0.8, 120)
    }
    clearSight(hero.x, hero.y + 1, 2.8, 3.5, 0.985)
    for (const d of level.dens) clearSight(d.x, d.y + 1, 2.4, 2.9, 0.94)
    for (const f of level.harvest) if (!collected(f.area)) clearSight(f.x, f.y, 2, 2.3, 0.96)
    for (const p of level.pools) clearSight(p.x, p.y, p.w * 0.9, 2, 0.81)
    for (const h of level.traps) {
      if (h.kind === 'swing') {
        const pod = swingAt(h, t)
        clearSight(pod.x, pod.y, 2.4, 2.4, 0.94)
      } else if (h.kind === 'maw') clearSight(h.x, h.y + 2.25, 5.6, 4.1, 0.9)
      else clearSight(h.x, h.y + 0.38, 3.2, 1.65, 0.96)
    }
    for (const f of level.floors) clearSight(f.x, f.y, f.w * 0.73, 1.42, 0.84)
    ctx.restore()
  }
}
