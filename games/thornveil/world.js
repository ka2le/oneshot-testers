'use strict'
// Distances are in metres. Forward progress along the valley is +s (world -Z).
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const mix = (x, y, t) => x + (y - x) * t
const ease = (t) => ((t = clamp(t)), t * t * (3 - 2 * t))
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const distance = (a, b) => Math.hypot(a.x - b.x, a.s - b.s)
function randomSequence(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const glades = [
  {
    name: 'Briar Hollow',
    length: 48,
    width: 10,
    bend: 4,
    hill: 0,
    fog: 0x448483,
    bloom: 0xff7227,
    // offset from trail, distance into clearing, radius, height (zero denotes a tree)
    cover: [
      [-4, 10, 1.05, 0],
      [4.6, 14, 1.5, 1.8],
      [-5, 21, 1.9, 2.4],
      [2.5, 26, 1, 0],
      [-2.8, 33, 1.35, 1.5],
      [5, 36, 1.15, 0],
    ],
    packs: [
      [0, 'h -0.5 12'],
      [10, 's 3 28,h -2 24'],
      [22, 'h -3 39,m 1 42,h 4 38'],
    ],
  },
  {
    name: 'Rimewood Pass',
    length: 60,
    width: 11,
    bend: -7,
    hill: 3,
    fog: 0x54769a,
    bloom: 0x85e8ff,
    cover: [
      [-3.4, 11, 1.65, 2.2],
      [3, 15, 0.9, 0],
      [-6, 20, 1.2, 0],
      [0.1, 26, 2, 2.65],
      [6, 30, 1.4, 0],
      [-5, 36, 1.7, 1.6],
      [2.4, 42, 1.4, 0],
      [-2.5, 47, 1.25, 2.15],
    ],
    packs: [
      [0, 's -1 16,h 4 20'],
      [12, 's -4 33,f 4 29,h 0 37'],
      [24, 'f -6 43,m 5 46'],
      [36, 'o -1 52,h 3 50,s -3 55'],
    ],
  },
  {
    name: 'The High Garden',
    length: 68,
    width: 16,
    bend: 6,
    hill: 1,
    fog: 0x568574,
    bloom: 0xff9842,
    cover: [
      [3, 9, 1, 0],
      [-4.8, 15, 1.55, 1.5],
      [6, 19, 1.9, 2.35],
      [-8, 26, 1, 0],
      [0.8, 29, 1.2, 1.4],
      [10, 32, 1, 0],
      [-5, 38, 2, 2],
      [5, 43, 1, 0],
      [-10, 45, 1.5, 0],
      [0.4, 52, 1.7, 2.2],
      [6, 54, 1.4, 0],
    ],
    packs: [
      [0, 'h 0 16,m 3 23'],
      [10, 'b -4 31,h 8 34,s -7 35,s 4 38,o 0 41'],
      [28, 'f 2 45,t -3 51,m 8 48'],
      [42, 'b 1 58,s -7 55,o 4 57,h -4 60'],
    ],
  },
  {
    name: 'Thorn Cathedral',
    length: 70,
    width: 13,
    bend: -6,
    hill: 5,
    fog: 0x6a587e,
    bloom: 0xf28cff,
    cover: [
      [-3.2, 10, 1.3, 0],
      [4, 13, 1.7, 2.8],
      [0.6, 21, 1.25, 0],
      [-5, 25, 1.75, 2.15],
      [6, 31, 1, 0],
      [-1.4, 34, 1.65, 2.25],
      [-7.5, 40, 1.3, 0],
      [4, 42, 1.6, 1.6],
      [0.6, 49, 1.2, 0],
      [-5, 55, 1.75, 2.7],
      [5, 59, 1.2, 0],
    ],
    packs: [
      [0, 't 0 19,f -4 20,o 4 24'],
      [12, 's 4 34,b -5 39,h 2 32,m 0 44'],
      [25, 'f -3 43,h 5 48,o 4 53,t 0 58,s -1 54'],
      [44, 'm 4 63,s -3 64,b 1 64,f 4 54,t -4 59'],
    ],
  },
  {
    name: 'The Black Crown',
    length: 55,
    width: 15,
    bend: 2,
    hill: 6,
    fog: 0x8c4a58,
    bloom: 0xff6138,
    cover: [
      [-4.4, 12, 1, 0],
      [5.3, 15, 1.35, 2.1],
      [-8, 25, 1.65, 2.4],
      [8, 30, 1.2, 0],
      [-1.5, 35, 1.25, 1.6],
      [-7, 41, 1.1, 0],
      [6, 43, 1.35, 2.6],
    ],
    packs: [
      [0, 's -3 20,b 3 22,o 0 26'],
      [15, 'd 0 37,h -6 33,f 6 36,t -9 38'],
    ],
  },
]
let valleyLength = 0
glades.forEach((g, i) => {
  g.i = i
  g.start = valleyLength
  valleyLength += g.length
  g.end = valleyLength
})
function region(s) {
  for (const g of glades) if (s < g.end) return g
  return glades[4]
}
function center(s) {
  const g = region(s),
    t = clamp((s - g.start) / g.length)
  return g.bend * Math.sin(t * Math.PI) ** 2 + 1.36 * Math.sin(s * 0.205)
}
function width(s) {
  const g = region(s),
    t = Math.min(s - g.start, g.end - s)
  return mix(3.55, g.width + 0.82 * Math.sin(s * 0.42) + 0.45 * Math.sin(s * 1.1), ease(t / 13))
}
function trail(s) {
  return center(s) + Math.sin(s * 0.32) * 1.25 * ease((width(s) - 4) / 5)
}
function ground(x, s) {
  const g = region(s),
    d = s - g.start,
    dx = x - center(s)
  let height = mix(glades[Math.max(g.i - 1, 0)].hill, g.hill, ease(d / 21))
  height +=
    0.22 * Math.sin(s * 0.267) +
    0.09 * Math.sin(x * 0.77 + s * 0.31) +
    0.1 * Math.cos(x * 0.4 - s * 0.53) +
    0.042 * Math.sin(x * 1.23 + s * 0.63)
  if (g.i === 2) height += 5.5 * ease(d / 14) * ease((35 - d) / 16) * ease((7 - dx) / 9)
  if (g.i === 1 || g.i === 3)
    height += 1.85 * (1 + Math.sin(d * 0.25)) * 0.5 * ease(d / 12) * ease((g.length - d) / 10) * ease((dx + 3) / 6)
  if (g.i === 4) height += 2.5 * ease((d - 30) / 16) * ease((g.length - d) / 9)
  const edge = Math.max(Math.abs(dx) - width(s) + 1.4, -s - 1, s - valleyLength - 1)
  return height + 0.37 * ease(edge / 2.5) + Math.max(0, edge - 1.6) * (0.74 + 0.29 * Math.sin(s * 0.52 + x * 0.35))
}
const obstacles = []
for (const g of glades) {
  for (const [x, d, r, h] of g.cover) {
    const s = g.start + d
    obstacles.push({ x: center(s) + x, s, r, h: h || 16, tree: !h })
  }
  for (const sign of [-1, 1]) obstacles.push({ x: center(g.end) + sign * 3.1, s: g.end, r: 1, h: 6, pillar: true })
}
for (const o of obstacles) o.y = ground(o.x, o.s)
// Visibility and projectiles use the same height field and cover.
function clearLine(a, b, pad = 0.03) {
  const dx = b.x - a.x,
    ds = b.s - a.s,
    l = dx * dx + ds * ds
  if (l < 0.0001) return true
  const near = Math.min(a.s, b.s) - 2.5,
    far = Math.max(a.s, b.s) + 2.5
  for (const o of obstacles) {
    if (o.s < near || o.s > far) continue
    const t = clamp(((o.x - a.x) * dx + (o.s - a.s) * ds) / l)
    if (
      (a.x + dx * t - o.x) ** 2 + (a.s + ds * t - o.s) ** 2 < (o.r + pad) ** 2 &&
      mix(a.y, b.y, t) < o.y + o.h + pad
    )
      return false
  }
  const n = Math.ceil(Math.sqrt(l) * 0.95)
  for (let i = 1; i < n; i++) {
    const t = i / n
    if (ground(a.x + t * dx, a.s + t * ds) + pad > mix(a.y, b.y, t)) return false
  }
  return true
}
function constrain(p, r, minS, maxS) {
  p.s = clamp(p.s, minS, maxS)
  for (const o of obstacles) {
    if (Math.abs(o.s - p.s) > 3.5) continue
    const dx = p.x - o.x,
      ds = p.s - o.s,
      dist = Math.hypot(dx, ds)
    if (dist < r + o.r) {
      p.x = o.x + (dist ? dx / dist : 1) * (r + o.r)
      p.s = o.s + (dist ? ds / dist : 0) * (r + o.r)
    }
  }
  p.s = clamp(p.s, minS, maxS)
  const w = width(p.s) - r,
    c = center(p.s)
  p.x = clamp(p.x, c - w, c + w)
}
// Walkable nav lattice. Rebuild the distance field when the player moves to
// a different cell. The neighbour choice biases each pursuer to its own flank.
function navigation(g) {
  const cols = 51,
    cells = [],
    neighbours = [1, -1, cols, -cols, cols + 1, cols - 1, 1 - cols, -1 - cols]
  for (let d = 0; d <= g.length; d++) {
    const s = g.start + d
    for (let x = -25; x <= 25; x++) {
      const free =
        d > 0 &&
        d < g.length &&
        Math.abs(center(s) - x) < width(s) - 0.63 &&
        !obstacles.some((o) => Math.abs(o.s - s) < 3 && (x - o.x) ** 2 + (s - o.s) ** 2 < (o.r + 0.75) ** 2)
      cells.push(free ? { x, s, links: [], cost: 9999 } : null)
    }
  }
  cells.forEach((cell, i) => {
    if (!cell) return
    for (const n of neighbours) if (cells[i + n]) cell.links.push(cells[i + n])
  })
  function nearest(p) {
    let best = null,
      dd = Infinity
    const i = Math.round(p.s - g.start) * cols + 25 + Math.round(p.x)
    if (cells[i]) return cells[i]
    for (let j = -4; j <= 4; j++)
      for (let k = -4; k <= 4; k++) {
        const c = cells[i + j * cols + k]
        if (!c) continue
        const d = (c.x - p.x) ** 2 + (c.s - p.s) ** 2
        if (d < dd) {
          best = c
          dd = d
        }
      }
    return best
  }
  let goal
  return (e, p) => {
    const dest = nearest(p),
      cell = nearest(e)
    if (!dest || !cell) return p
    if (dest !== goal) {
      goal = dest
      for (const c of cells) if (c) c.cost = 9999
      const queue = [dest]
      dest.cost = 0
      for (let j = 0; j < queue.length; j++) {
        const c = queue[j]
        for (const n of c.links)
          if (n.cost > c.cost + 1) {
            n.cost = c.cost + 1
            queue.push(n)
          }
      }
    }
    if (cell === goal) return p
    let best = null,
      score = Infinity
    for (const n of cell.links) {
      const cost = n.cost * 3 + distance(n, p) * 0.4 + distance(e, n) * 0.22 + e.side * (n.x - cell.x) * 0.24
      if (cost < score) {
        score = cost
        best = n
      }
    }
    return best || p
  }
}
