'use strict'
// A hub with two wings. Each shelter has its own fruit trail. The upper
// keep has a separate floor so the view from the garden stays open.
const regions = [
  { name: 'Bloomveil Court', season: 'Eternal spring', bio: 0, type: 0 },
  { name: 'Cindervein', season: 'Ember vaults', bio: 1, type: 6 },
  { name: 'The Stillwhite', season: 'Frost cloister', bio: 2, type: 2 },
  { name: 'Honeyspire', season: 'Summer ramparts', bio: 3, type: 3 },
  { name: 'The Steamward', season: 'Twilight belfry', bio: 5, type: 7 },
  { name: 'Elder’s Crown', season: 'Living keep', bio: 4, type: 4 },
]
const crownY = 36
function kingdom(seed) {
  const rand = random(seed)
  const between = (min, max) => min + (max - min) * rand()
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const floors = [],
    pools = [],
    traps = [],
    dens = [],
    harvest = [],
    walls = []
  function floor(x, y, w, area, kind = 'stone') {
    const f = { id: floors.length, x, y, w, l: x - w / 2, r: x + w / 2, area, kind, thin: kind === 'bough' }
    floors.push(f)
    return f
  }
  function den(f, dir) {
    const { x, y, area } = f
    const type = regions[area].type
    const home = area === 0
    dens[area] = {
      area,
      type,
      dir,
      x: home ? 2.95 : x + dir * 1.65,
      y,
      floor: f,
      arch: home ? -2.35 : x - dir * 1.45,
      coat: home ? 0 : pick([0, 0, 1]),
    }
  }
  function fruit(f) {
    harvest[f.area] = { x: f.x, y: f.y + 1.06, type: regions[f.area].type, area: f.area, floor: f }
  }
  const home = floor(-1, 0, 12.5, 0, 'haven')
  den(home, 1)
  const berry = floor(9.64, 1.05, 4.26, 0, 'berry')
  fruit(berry)
  // Keep the original seed sequence and checkpoint ids on the battlements.
  // The new underground floors are appended after both wings are planned.
  rand()
  const roads = []

  function wing(dir, start, first) {
    let last = start,
      area = first
    const edge = () => (dir > 0 ? last.r : last.l)
    const late = () => area >= 3
    function step(w, gap, rise, kind) {
      const next = floor(edge() + dir * (gap + w / 2), last.y + rise, w, area, kind)
      rand()
      last = next
      return next
    }
    function hazard(kind) {
      const { x, y, w } = step(kind === 'thorns' ? 10.2 : 13.8, between(2.4, 3.65), between(-1.5, 0.6), kind)
      traps.push({
        x,
        y,
        w,
        area,
        kind,
        phase: rand() * TAU,
        speed: between(1.64, 1.97) + (late() ? 0.23 : 0),
      })
    }
    function hops(count, difficult) {
      for (let i = 0; i < count; i++) {
        const rise = between(-1.75, 2.1)
        const gap = between(2.8, rise > 1.4 ? 4.2 : 5.2)
        step(between(3.35, 5.55), gap, rise, 'stone')
        if (difficult && i === 0) step(between(4.5, 6), between(6.6, 8.25), between(1.6, 3.6), 'spire')
      }
    }
    function approach() {
      const start = last
      const offset = floors.length
      const gauntlet = late() ? ['thorns', 'swing', 'maw'] : dir > 0 ? ['thorns', 'swing'] : ['maw', 'thorns']
      // Shuffle challenge order while always teaching a low jump before the first swing.
      if (late()) {
        for (let i = 2; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1))
          ;[gauntlet[i], gauntlet[j]] = [gauntlet[j], gauntlet[i]]
        }
      }
      const extra = Math.floor(rand() * gauntlet.length)
      gauntlet.forEach((trap, i) => {
        if (i === extra) hops(pick([1, 2]), late())
        hazard(trap)
      })
      den(step(9.6, between(2.9, 4.25), between(-0.9, 1.6), 'haven'), dir)
      // The winter passage descends into the roots. On the far side of
      // the wing gates the long jumps are also climbs to the ramparts.
      const route = floors.slice(offset)
      let elevation = start.y
      for (const f of route) {
        const dy = area === 2 ? -1.86 : area === 1 ? -0.75 : area === 4 ? -1.5 : 1.72
        elevation += dy + 0.39 * sin(f.x)
        f.y = elevation
        const h = traps.find((t) => t.x === f.x && t.area === area)
        if (h) h.y = elevation
      }
      dens[area].y = last.y
      roads.push({ start: area === 1 ? home : start, end: last, dir, area })
    }
    function orchard() {
      const trial = late() ? pick(['swing', 'maw', 'thorns']) : dir > 0 ? 'maw' : 'swing'
      hazard(trial)
      // Leave clear sky below the fruit branch and its drop back to the
      // road. Even the longest switchback must end past the tree's teeth.
      hops(late() ? 2 : 3, late())
      const base = step(6, between(2.7, 4.1), between(0.35, 1.36), 'fork')
      // The short branch doubles back over the road. One-way root tops
      // let the traveller drop straight back toward the waiting animal.
      const down = area === 1 || area === 4
      if (down) {
        let y = dens[area].y
        for (const f of floors.slice(dens[area].floor.id + 1)) {
          f.y = y -= 0.68 + 0.3 * sin(f.x)
          const hazard = traps.find((t) => t.x === f.x && t.area === area)
          if (hazard) hazard.y = f.y
        }
      }
      const sign = down ? -1 : 1
      const rise = sign * (late() ? between(3.95, 4.55) : between(2.17, 2.53))
      let top = floor(base.x - dir * 4.45, base.y + rise, 3.3, area, 'bough')
      // Some orchards grow across the road. Others fold back on
      // themselves into a vertical climb above the lower branches.
      const tower = area === 5 || (area === 2 || area === 3 ? rand() < 0.72 : rand() < 0.28)
      const count = tower ? pick([3, 4]) : pick([2, 3])
      const route = [top]
      for (let j = 0; j < count; j++) {
        const dx = late() && j === 0 ? between(9, 10.1) : between(5.45, 6.45)
        const dy = tower && late() && j >= 2 ? between(3.35, 4.28) : between(1.77, 2.34)
        const turn = tower && j === 2 ? -1 : 1
        top = floor(top.x - turn * dir * dx, top.y + sign * dy, j === count - 1 ? 4.35 : 3.5, area, 'bough')
        route.push(top)
      }
      fruit(top)
      if (down) for (const f of route) f.below = true
      harvest[area].fork = base
      harvest[area].route = route
      harvest[area].down = down
      roads.push({ start: dens[area].floor, end: base, dir, area, orchard: true })
    }
    if (first < 3) {
      approach()
      orchard()
      area += 2
      const gate = step(7.5, 4.65, 4.94, 'gate')
      gate.dir = dir
      walls.push(gate)
    }
    approach()
    orchard()
  }
  wing(1, berry, 1)
  wing(-1, home, 2)
  const crown = floor(0, crownY, 10, 5, 'portal')
  wing(1, crown, 5)
  const road = floors.filter((f) => !f.thin)
  const chambers = []
  function pool(x, w, y, area, roof) {
    pools.push({ x, w, l: x - w / 2, r: x + w / 2, y, area, roof, lava: true })
  }
  // Only the east drawbridge has molten rock directly below it. A missed
  // jump at the west gate lands on a short stair back to the fork.
  for (const gate of walls) {
    const bank = harvest[gate.area - 2].fork
    const x = gate.x - gate.dir * (gate.w / 2 + 2.325)
    if (gate.dir > 0) pool(x, 4.65, bank.y - 1.65, bank.area)
    else floor(x, bank.y - 2.2, 4.65, bank.area, 'cellar')
  }
  const courtDepth = Math.min(dens[1].y, dens[2].y) - 8.6
  for (const room of roads) {
    const { start, end, dir, area, orchard } = room
    const first = start === home
    const a = first ? 0 : start.x * dir + start.w / 2
    const b = end.x * dir - end.w / 2
    const route = road.filter((f) => f.area === area && f.x * dir > a && f.x * dir < b)
    for (const f of route) f.deck = true
    if (first) home.deck = berry.deck = true
    const fruit = harvest[area],
      sunken = orchard && fruit.down
    const lowest = Math.min(start.y, end.y, ...route.map((f) => f.y))
    const y = first ? courtDepth : sunken ? fruit.floor.y - 2.4 : lowest - between(9.6, 12.2)
    const roomFloor = (u, h, w, kind) => {
      const f = floor(u * dir, h, w, area, kind)
      f.below = true
      f.thin = kind === 'root'
      f.deck = kind === 'gallery'
      f.roof = start.y + (end.y - start.y) * ((u - a) / (b - a))
      if (first && u < 11) f.area = 0
      return f
    }
    // Break the foundations into short sections for streaming. Most of
    // a fall leads to a lamp-lit corridor with a choice of two climbs.
    const molten = !orchard && [1, 3, 5].includes(area)
    const pit = molten ? between(3.5, 5.2) : 0
    const mid = a + (b - a) * between(0.44, 0.56)
    if (molten) pool(mid * dir, pit, y - 0.86, area, start.y + ((end.y - start.y) * (mid - a)) / (b - a))
    function foundation(l, r) {
      const n = Math.ceil((r - l) / 13)
      for (let j = 0; j < n; j++) roomFloor(l + ((r - l) * (j + 0.5)) / n, y, (r - l) / n, 'cellar')
    }
    foundation(a, mid - pit / 2)
    foundation(mid + pit / 2, b)
    // Switchback shafts connect the stone floors, with a landing on
    // every storey. Even pre-wing rooms are escapable on a single jump.
    function shaft(u, sign, exit) {
      const steps = Math.ceil((exit.y - y) / 2.6)
      const ascent = []
      for (let j = 1; j < steps; j++) {
        const narrow = j % 2 === 1
        const h = exit.y - ((exit.y - y) * j) / steps
        // Keep the last foothold clear of the lip of an adjoining trap.
        const top = j === 1 && exit !== home
        const tile = roomFloor(
          u + sign * (top ? 1.45 : narrow ? 2.6 : 7.3),
          h,
          top ? 2.1 : narrow ? 3.55 : 5.25,
          narrow ? 'root' : 'gallery',
        )
        tile.exit = exit.id
        ascent.push(tile)
      }
      return ascent
    }
    const entrance = shaft(first ? 1.1 : a, 1, start)
    const far = sunken ? fruit.route : shaft(b, -1, end)
    const right = sunken ? Math.min(...far.map((f) => dir * f.x)) - 4.9 : b - 12.6
    const left = a + (first ? 13.7 : 12.6)
    // A fallen traveller can rejoin the path at an ordinary stone ledge
    // partway across a hall. Avoid exits inside traps and starts in lava.
    const midway = []
    const stone = route
      .filter(
        (f) =>
          (f.kind === 'stone' || f.kind === 'spire') &&
          f.x * dir >= left &&
          f.x * dir <= right &&
          (!molten || Math.abs(f.x * dir - mid) > pit / 2 + 2.25),
      )
      .sort((a, b) => Math.abs(a.x * dir - mid) - Math.abs(b.x * dir - mid))[0]
    if (stone && right - left > 10) {
      const u = stone.x * dir
      const offset = (u - left > right - u ? -1 : 1) * (3.9 + 0.65 * sin(stone.x))
      const steps = Math.ceil((stone.y - y) / 2.63)
      midway.push(stone)
      for (let j = 1; j < steps; j++) {
        const side = j % 2 === 0 && (!molten || Math.abs(u + offset - mid) > pit / 2 + 2)
        const tile = roomFloor(
          u + (side ? offset : 0),
          stone.y - ((stone.y - y) * j) / steps,
          side ? 4.1 : 3.35,
          side ? 'gallery' : 'root',
        )
        tile.exit = stone.id
        midway.push(tile)
      }
    }
    // Balcony runs, open wells and multiple elevations across the same
    // horizontal stretch. Their holes alternate with the surface gaps.
    const count = Math.max(0, Math.round((right - left) / 10))
    for (let i = 0; i < count; i++) {
      const step = (right - left) / count
      const u = left + step * (i + 0.5)
      const line = start.y + ((end.y - start.y) * (u - a)) / (b - a)
      const h = Math.min(line - 4.5, lowest + 3.9) - between(0.15, 1.15)
      function balcony(v, height, w) {
        if (!midway.some((f) => Math.abs(f.x * dir - v) < (w + f.w) / 2 + 0.8))
          roomFloor(v, height, w, 'gallery')
      }
      balcony(u, h, Math.max(3, step - between(2.8, 4.2)))
      if (h - y > 8.4) balcony(u + step * 0.36, y + between(4.1, 5.1), step * 0.75)
    }
    chambers.push({ area, dir, a, b, y, start, end, orchard, entrance, far, midway })
  }
  const bridge = floor(0, chambers[0].entrance[1].y, 7.5, 0, 'gallery')
  bridge.below = bridge.deck = true
  return { seed, home, floors, pools, traps, dens, harvest, walls, crown, road, chambers }
}

function swingAt(trap, t) {
  const a = 0.93 * sin(trap.phase + trap.speed * t),
    length = 4.4
  return { a, x: trap.x + length * sin(a), y: trap.y + 5.29 - length * cos(a) }
}
// A brief warning, a snap and a long recovery. The maw only wakes on entry.
function jawAt(age) {
  return smooth((age - 0.78) / 0.245) * (1 - smooth((age - 1.33) / 0.5))
}
