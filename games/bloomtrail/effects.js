'use strict'
function particles(dt, t) {
  for (const s of sparks) {
    s.x += s.vx * dt
    s.z += s.vz * dt
    s.y += s.vy * dt
    s.vy -= 11 * dt
    s.t -= dt
    const p = screen(s, s.y)
    star(p.x, p.y, s.size * scale * clamp(s.t * 6), s.c)
  }
  sparks = sparks.filter((s) => s.t > 0)
  const petal = ['#ffd4d6', '#ffab49', '#edffff', '#fff98a', '#99f997', '#9afcde'][surface(hero).bio]
  for (let i = 0; i < 85; i++) {
    const x =
      ((((i * 193.771 + t * (11 + (i % 13)) - cam.x * scale + sin(t + i) * 11) % (width + 40)) + width + 40) %
        (width + 40)) -
      20
    const y =
      ((((i * 98.33 + t * (5 + (i % 23)) - cam.z * scale * sy) % (height + 40)) + height + 40) %
        (height + 40)) -
      20
    ctx.globalAlpha = 0.58 + 0.39 * sin(i + t)
    if (i % 3 === 0) star(x, y, 2 + (i % 4), '#ffffb3')
    else {
      ctx.fillStyle = i % 2 ? petal : '#fff6c1'
      ctx.beginPath()
      ctx.ellipse(x, y, 1.1 + (i % 3), 1 + Math.abs(cos(t + i)) * 1.17, sin(i + t) * 1.9, 0, TAU)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
  for (const n of texts) {
    n.t -= dt
    const p = screen(n, n.y + 1.69 * (1 - n.t) ** 0.6)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '800 ' + (n.big ? 24 : 17) + 'px Nunito, sans-serif'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 4
    ctx.strokeStyle = '#312638b5'
    ctx.fillStyle = n.c
    ctx.globalAlpha = clamp(n.t * 4)
    ctx.strokeText(n.txt, p.x, p.y)
    ctx.fillText(n.txt, p.x, p.y)
  }
  texts = texts.filter((n) => n.t > 0)
  ctx.globalAlpha = 1
}

function waterWake(t) {
  const s = surface(hero)
  if (!s.depth || s.bio === 2) return
  const p = screen(hero, s.y + 0.06)
  for (let i = 0; i < 2; i++) {
    const age = (t * 1.1 + i * 0.5) % 1,
      r = (0.49 + age * 0.9) * scale
    ctx.beginPath()
    ctx.ellipse(p.x, p.y, r, r * sy, 0, 0.14 + age, Math.PI * 1.92 + age)
    ctx.strokeStyle = 'rgba(215,255,255,' + 0.82 * (1 - age) + ')'
    ctx.lineWidth = 1.6
    ctx.stroke()
  }
}
