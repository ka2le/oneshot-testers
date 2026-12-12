'use strict'
// Planar world space, in metres. The same geometry drives navigation and the map.
const TAU = Math.PI * 2,
  sin = Math.sin,
  cos = Math.cos
const clamp = (v, l = 0, h = 1) => Math.max(l, Math.min(v, h))
const point = (x, z) => ({ x, z }),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const toward = (a, b, t) => point(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)
const offset = (p, a, r) => point(p.x + r * cos(a), p.z + r * sin(a))
const angle = (p, q) => Math.atan2(q.z - p.z, q.x - p.x)
const along = (p, a, b) =>
  clamp(((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / (dist(a, b) ** 2 || 1))
const nearest = (p, list) => list.reduce((v, q) => (!v || dist(p, q) < dist(p, v) ? q : v), null)
function random(seed) {
  return () => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const biomes = [
  {
    name: 'Bloomveil Grove',
    season: 'Spring',
    tint: '#a7de8a',
    grass: 0xa8d879,
    edge: 0x5eae83,
    leaf: 0x55b780,
    pine: 0x419783,
    tree: 0xff9fbb,
    flower: 0xfa87ae,
    trail: 0xefd39a,
    stone: 0xb1bcb0,
    story:
      'Groveflowers travel between trees on the backs of prowlers. When a prowler falls, its pink pollen restores 8 health.',
  },
  {
    name: 'Cinderleaf Vale',
    season: 'Autumn',
    tint: '#f6b37f',
    grass: 0xe9b968,
    edge: 0xb06e61,
    leaf: 0xda6e45,
    pine: 0x96665b,
    tree: 0xff8845,
    flower: 0xffe26e,
    trail: 0xf0cd91,
    stone: 0xc2a893,
    story:
      'The trees shed year-round. Rootknives hide among the leaves, then spit hard seeds across the path.',
  },
  {
    name: 'Rimebell Reach',
    season: 'Winter',
    tint: '#c1e0ff',
    grass: 0xe2f3ff,
    edge: 0xa2badb,
    leaf: 0x8dbdd9,
    pine: 0x6396b4,
    tree: 0xbfaaf7,
    flower: 0x77deed,
    trail: 0xbacedc,
    stone: 0x9ca8c6,
    story:
      'Below the snow the roots are still warm. Snowkeels surface to rush you in a straight line. Step aside when the ice rings.',
  },
  {
    name: 'Sunhoney Wilds',
    season: 'Summer',
    tint: '#f9e889',
    grass: 0xcada66,
    edge: 0x73ac77,
    leaf: 0x75b546,
    pine: 0x438975,
    tree: 0xf8ce50,
    flower: 0xff8458,
    trail: 0xe9c384,
    stone: 0xc3b88d,
    story:
      'Summer never ends here. Pools of slow time keep whole broods dormant. Lure a hunter into a blue pool to slow it down.',
  },
]
function dungeon(seed, depth) {
  const rand = random(seed),
    rooms = [],
    links = [],
    mobs = [],
    chests = [],
    solids = [],
    pools = []
  const start = (depth - 1) % 4,
    order = [1, 2, 3].map((n) => (n + start) % 4)
  if (rand() < 0.5) order.reverse()
  const add = (i, j, from, bio) => {
    const a = depth === 1 ? -0.696 : -0.45 - rand() * 0.55
    const dir = rooms[0]?.dir ?? a
    const r = {
      ...offset(offset(point(0, 0), dir, 23 * i), dir + Math.PI / 2, 23 * j),
      i,
      j,
      dir,
      id: rooms.length,
      bio,
      radius: rooms.length ? 8.3 + rand() * 1.7 : 10.55,
      seed: (rand() * 1e8) | 0,
      edges: [],
      props: [],
    }
    rooms.push(r)
    if (from) {
      const link = { a: from, b: r }
      links.push(link)
      from.edges.push(r)
      r.edges.push(from)
    }
    return r
  }
  let end = add(0, 0, null, start)
  const n = 5 + Math.min(3, depth - 1)
  let side = rand() < 0.5 ? 1 : -1
  for (let i = 1; i < n; i++) {
    const turn = i > 1 && i < n - 1 && (i === 2 || rand() < 0.52) && rooms.at(-2).i !== end.i
    end = add(end.i + Number(!turn), end.j + (turn ? side : 0), end, order[(i - 1) % 3])
    if (turn && rand() < 0.65) side *= -1
  }
  end.boss = true
  const exit = offset(end, angle(end.edges[0], end), 5.5)
  for (const r of rooms.slice(1, n - 1)) {
    if (r.id > 1 && rand() < 0.55) continue
    for (const j of [1, -1]) {
      if (rooms.some((p) => p.i === r.i && p.j === r.j + j)) continue
      const bonus = add(r.i, r.j + j, r, (r.bio + 2) % 4)
      bonus.bonus = true
      break
    }
  }
  const spawn = (p, r, type, boss = false) => {
    const hp = Math.round(
      (boss ? 310 : type === 1 ? 29 : type === 3 ? 55 : 36) * (1 + 0.44 * (depth - 1) + r.id * 0.09),
    )
    mobs.push({
      ...p,
      home: point(p.x, p.z),
      id: mobs.length,
      room: r.id,
      type,
      boss,
      hp,
      max: hp,
      face: p.x > r.x ? 2.16 : 1.04,
      cool: 0.5 + rand(),
      phase: rand() * 6,
    })
  }
  for (const r of rooms) {
    const R = r.radius
    r.paths = r.edges.map((b) => offset(r, angle(r, b), R + 0.4))
    if (!r.id) r.paths.push(offset(r, r.dir + Math.PI, R + 0.5))
    if (r.boss) r.paths.push(exit)
    const free = (p, gap) => r.paths.every((t) => dist(p, toward(r, t, along(p, r, t))) > gap)
    const prop = (p, kind, size, rad = 0) => {
      r.props.push({ ...p, kind, size })
      if (rad) solids.push({ ...p, rad: rad * size })
    }
    if (!r.id) {
      r.paths.push(point(-5.4, -4.5))
      for (const [x, z, k, s, d] of [
        [-8.75, -1.7, 'cherry', 1.22, 0.93],
        [-9.1, 1.8, 'pine', 0.95, 0.6],
        [-6.1, -7.2, 'pine', 1.13, 0.7],
        [-2.8, -8.7, 'cherry', 1.02, 1],
        [0.5, -8.8, 'pine', 1.15, 0.7],
        [2, -7.7, 'pine', 0.76, 0.6],
        [-8.7, 5.5, 'cherry', 1.04, 1],
        [-5.65, 8.28, 'pine', 1.1, 0.7],
        [-0.72, 10.36, 'cherry', 0.73, 1],
        [9.9, -1.2, 'cherry', 0.87, 1],
        [9.6, 2.4, 'pine', 0.82, 0.65],
        [7.4, 7.23, 'cherry', 0.86, 1],
        [-2.5, -5.7, 'pillar', 1.07, 0.6],
        [-1.15, -6, 'pillar', 0.59, 0.66],
        [-5.65, 1, 'pillar', 0.7, 0.64],
        [-5.2, 4.3, 'lamp', 1, 0.4],
        [3.3, 5.6, 'crystal', 1.16, 0.65],
        [-6, -1.75, 'crystal', 0.92, 0.55],
        [6.9, -0.35, 'lamp', 1.15, 0.4],
        [0.4, 6.8, 'pillar', 0.69, 0.55],
        [-3, 6.65, 'lamp', 1, 0.4],
      ])
        prop(point(x, z), k, s, d)
      const gate = offset(r, r.dir, 7.15)
      prop(gate, 'arch', 1)
      for (const s of [-1, 1]) solids.push({ ...offset(gate, r.dir + Math.PI / 2, s * 1.86), rad: 0.65 })
      for (const [x, z, type] of [
        [3.5, 1.03, 0],
        [-3.24, 2.12, 0],
        [0.46, -4.65, 1],
        [4.51, 3.95, 0],
      ])
        spawn(point(x, z), r, type)
      chests.push({ ...point(-4.5, -3.55), id: 0, room: 0 })
    } else {
      const k = rand() * 6
      for (let j = 0; j < 20; j++) {
        const p = offset(r, k + (TAU * j) / 20, R - 0.35 - rand() * 1.15)
        if (free(p, 2.1)) {
          const kind = ['cherry', 'pine', 'pillar', 'pine', 'cherry', 'crystal'][(rand() * 6) | 0]
          prop(p, kind, 0.74 + rand() * 0.63, 0.72)
        }
      }
      for (const t of r.edges)
        prop(offset(offset(r, angle(r, t), R - 2), angle(r, t) + 1.57, 1.9), 'lamp', 1, 0.36)
      if (r.bio === 3 || r.bonus) pools.push({ ...offset(r, k + 2, 2.4), rad: 2.5 })
      if (r.boss) spawn(r, r, 4, true)
      const count = r.boss ? 2 : r.bonus ? 4 : 5 + ((rand() * 3) | 0)
      for (let j = 0; j < count; j++) {
        spawn(
          offset(r, (TAU * j) / count + k, 2.4 + rand() * 2.2),
          r,
          rand() < 0.58 ? [0, 1, 2, 1][r.bio] : (rand() * 3) | 0,
        )
      }
      if (!r.boss) chests.push({ ...offset(r, k + 1, 4.6), id: chests.length, room: r.id, rare: r.bonus })
    }
  }
  for (const { a, b } of links) if (a.bio !== b.bio) spawn(toward(a, b, 0.55), b, 3)
  function land(p, pad) {
    for (const r of rooms) if ((p.x - r.x) ** 2 + (p.z - r.z) ** 2 < (r.radius - 0.73 - pad) ** 2) return true
    for (const { a, b } of links) {
      const t = clamp(((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / 529)
      if ((p.x - a.x - (b.x - a.x) * t) ** 2 + (p.z - a.z - (b.z - a.z) * t) ** 2 < (1.46 - pad) ** 2)
        return true
    }
    return false
  }
  const clear = (p, pad = 0) =>
    land(p, pad) && !solids.some((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < (q.rad + 0.22 + pad) ** 2)
  function line(a, b, pad = 0) {
    const steps = Math.ceil(dist(a, b) / 0.23)
    for (let i = 1; i <= steps; i++) if (!clear(toward(a, b, i / steps), pad)) return false
    return true
  }
  // Rasterize once. Breadth-first traversal also snaps water taps to reachable shore.
  const grid = new Map(),
    key = (i, j) => i * 8192 + j
  for (const r of rooms)
    for (let i = Math.round(r.x * 2) - 26; i <= Math.round(r.x * 2) + 26; i++)
      for (let j = Math.round(r.z * 2) - 26; j <= Math.round(r.z * 2) + 26; j++) {
        const p = point(i / 2, j / 2)
        if (clear(p, 0.14)) grid.set(key(i, j), p)
      }
  for (const [id, p] of grid)
    p.adj = [1, -1, 8192, -8192, 8191, 8193, -8191, -8193]
      .map((k) => grid.get(id + k))
      .filter((q) => q && clear(toward(p, q, 0.5), 0.12))
  let scan = 0
  function path(a, b) {
    if (line(a, b, 0.12)) return [point(b.x, b.z)]
    const first =
      grid.get(key(Math.round(a.x * 2), Math.round(a.z * 2))) || nearest(a, Array.from(grid.values()))
    const queue = [first]
    first.v = ++scan
    first.prev = null
    let best = first,
      d = dist(first, b)
    for (let i = 0; i < queue.length && d > 0.35; i++) {
      const p = queue[i]
      for (const q of p.adj)
        if (q.v !== scan) {
          q.v = scan
          q.prev = p
          queue.push(q)
          const e = dist(q, b)
          if (e < d) {
            best = q
            d = e
          }
        }
    }
    const route = []
    for (let p = best; p; ) {
      route.unshift(point(p.x, p.z))
      let q = p.prev
      while (q?.prev && line(p, q.prev, 0.12)) q = q.prev
      p = q
    }
    if (route.length > 1 && line(a, route[1], 0.12)) route.shift()
    return route
  }
  return { rooms, links, mobs, chests, exit, solids, pools, clear, path, line }
}
