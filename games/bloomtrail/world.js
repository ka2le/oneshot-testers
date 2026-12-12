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
  },
  {
    name: 'Threadroot Jungle',
    season: 'High summer',
    tint: '#46bc98',
    grass: 0x68ba70,
    edge: 0x337668,
    leaf: 0x2d9363,
    pine: 0x198064,
    tree: 0x68cb49,
    flower: 0xff6153,
    trail: 0xd4b174,
    stone: 0x739692,
  },
  {
    name: 'Lantern Fen',
    season: 'Late autumn',
    tint: '#93b89a',
    grass: 0x9db66c,
    edge: 0x597c73,
    leaf: 0x67955d,
    pine: 0x3c7b73,
    tree: 0xa5bc58,
    flower: 0xef94dd,
    trail: 0xcbac83,
    stone: 0x89869e,
  },
]
const waters = [
  [
    0x50cbd7,
    0x93f6df,
    'Springwater',
    'The Hollow holds its seasons still. A flower carried on a Prowler’s back may reach a grove its parent will never see.',
  ],
  [
    0x42989c,
    0xaed89b,
    'Amber brook',
    'Cinderleaf trees grow new leaves inside the crown, pushing the old ones out. All that falling gold feeds the gourd beds.',
  ],
  [
    0x79c6f4,
    0xe1fbff,
    'Frozen lake',
    'Under the ice, warm roots feed a second forest. Look for its blue light where the snow gives way to stone.',
  ],
  [
    0x08b8dd,
    0x67f7f2,
    'Blue lagoon',
    'Time runs slowly around the blue nests. Eggs laid a wing’s breadth apart can hatch whole seasons apart.',
  ],
  [
    0x249d91,
    0x65efab,
    'Jade pool',
    'Look closely at the moving seams along the great boughs. Thousands of workers link their bodies to hold the canopy together.',
  ],
  [
    0x527a71,
    0x9bc38b,
    'Lily marsh',
    'Spore lanterns take over when leaf light fails. Follow the willows to find Lotus Pods floating between the roots.',
  ],
]
biomes.forEach((b, i) => {
  ;[b.water, b.shallow, b.pool, b.story] = waters[i]
})
const SIDE = 16,
  SPAN = 128
const origin = point(0, 0)
const keyOf = (i, j) => i + ',' + j
const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t))
const modDistance = (x) => Math.abs(x - SPAN * Math.round(x / SPAN))
// Only the first set of neighbours is directed, so that the unlock path is
// traversable for every seed. Outside it the mosaic continues in all directions.
const neighbourhood = [
  [5, 2, 1],
  [1, 0, 3],
  [3, 5, 4],
]
const homes = [
  [0, 0],
  [-1, 0],
  [0, -1],
  [1, 0],
  [1, 1],
  [0, 1],
]
const centerOf = (i, j) => point(i * SPAN, j * SPAN)
const homeOf = (bio) => centerOf(...homes[bio])
let seed, island, treasures, sanctuaries
function chunkSeed(i, j, salt = 0) {
  let n = seed ^ Math.imul(i, 0x1f123bb5) ^ Math.imul(j, 0x5f356495) ^ Math.imul(salt, 0x6d2b79f5)
  n = Math.imul(n ^ (n >>> 16), 0x21f0aaad)
  n = Math.imul(n ^ (n >>> 15), 0x735a2d97)
  return (n ^ (n >>> 15)) >>> 0
}
function region(i, j) {
  return neighbourhood[j + 1]?.[i + 1] ?? chunkSeed(i, j, 7) % biomes.length
}
const bridgeDir = -0.696
const across = (x, z) => x * cos(bridgeDir) + z * sin(bridgeDir)
const lateral = (x, z) => z * cos(bridgeDir) - x * sin(bridgeDir)
const onBridge = (x, z) => across(x, z) > 8.95 && across(x, z) < 19.48 && Math.abs(lateral(x, z)) < 1.53
function sample(x, z) {
  const d = Math.sqrt(x * x + z * z)
  if (d < 15) return { bio: 0, y: -0.7, depth: 1, trail: 99, patch: 0, slope: 0 }
  const a = seed % 173,
    b = seed % 311
  const u = x + sin(z * 0.054 + a) * 7 + 4 * sin(z * 0.133 + b) + 1.4 * cos(x * 0.3 + z * 0.44)
  const v = z + cos(x * 0.047 + b) * 8 + 4 * sin(x * 0.16 + a) + 1.3 * sin(z * 0.37 - x * 0.31)
  const i = Math.round(u / SPAN),
    j = Math.round(v / SPAN)
  const bio = region(i, j)
  // Meandering trails meet at every arch, and trace the shore of the landing.
  let trail = Math.min(
    modDistance(x + 3.1 * sin(z * 0.088) * sin((z * Math.PI) / SPAN)),
    modDistance(z + 3.1 * sin(x * 0.103) * sin((x * Math.PI) / SPAN)),
  )
  if (d < 34)
    trail = Math.min(
      Math.abs(d - 26),
      d < 26 ? 99 : trail,
      across(x, z) > 0 && d < 27 ? Math.abs(lateral(x, z)) : 99,
    )
  const patch = clamp(
    0.5 +
      0.21 * sin(x * 0.096 + z * 0.061 + b) +
      0.23 * cos(z * 0.178 - x * 0.055 + a) +
      0.1 * sin(x * 0.41 + z * 0.22),
  )
  const ripple =
    0.43 * sin(x * 0.148 + z * 0.079 + a) +
    0.39 * cos(z * 0.184 - x * 0.074 + b) +
    0.11 * sin(z * 0.37 + x * 0.369)
  const shore = 17 + 0.65 * sin(z * 0.53 + x * 0.3) + 0.43 * sin(x * 0.64 - z * 0.11)
  if (d < shore) return { bio, y: -0.7, depth: clamp((shore - d) * 0.75), trail: 99, patch, slope: 0 }
  const dx = x - i * SPAN,
    dz = z - j * SPAN
  // Regular basins in each region supplement the smaller noise-fed pools.
  const pool = Math.sqrt((dx - 24) ** 2 * 0.7 + (dz - 23) ** 2)
  const islandLake = i === 0 && j === 1 && pool < 18
  let wetness = Math.max(
    (ripple - (bio === 5 ? 0.21 : bio === 3 ? 0.39 : 0.53)) * 3.4,
    (11 - pool) * 0.4 + ripple * 0.4,
  )
  if (islandLake) wetness = Math.min((pool - 4) * 0.85, (14 - pool) * 0.54)
  if (d < 33) wetness = -1
  wetness = Math.min(wetness, (trail - 2.7) * 0.65)
  const depth = clamp(wetness)
  let slope = 0
  // Fade mountains out on the inside of a seasonal boundary. Winter has
  // snowy ridges, high valleys and ice shelves that share a level waterline.
  if (bio === 2) slope = smooth((64 - Math.max(Math.abs(u - i * SPAN), Math.abs(v - j * SPAN))) / 28)
  const hills = (bio === 2 ? 1.8 : bio === 5 ? 0.24 : 0.75) * (patch - 0.3)
  const ridge = slope * (6.6 + smooth((pool - 12) / 9) * 1.35 * sin(0.095 * x + a) * cos(0.077 * z + b))
  const y =
    -0.7 * (1 - smooth((d - shore) / 1.35)) +
    smooth((d - 20) / 12) * (ridge - 0.29 + smooth(-wetness * 1.72) * (0.4 + hills))
  return { bio, y, depth, trail, patch, slope }
}
function surface(p) {
  if (p.x * p.x + p.z * p.z < 10.36 ** 2 || onBridge(p.x, p.z))
    return { bio: 0, y: 0, depth: 0, trail: 0, patch: 0, slope: 0 }
  return sample(p.x, p.z)
}
const groundY = (p) => surface(p).y
const wildName = (s) =>
  s.depth > 0
    ? biomes[s.bio].pool
    : [
        ['Flower meadow', 'Cherry wood'],
        ['Gourd flats', 'Leafwood'],
        ['Windstep ridge', 'Snowpine grove'],
        ['Honey dunes', 'Palm garden'],
        ['Fern hollow', 'Living canopy'],
        ['Reed beds', 'Willow thicket'],
      ][s.bio][+(s.patch > 0.55)]
const equipment = [
  ['Windleaf', 'Walk 25% faster.', 'In the chest beside the spring arch.'],
  ['Mountain Boots', 'Climb snow ridges and cross ice.', 'Follow the east trail into Sunhoney Wilds.'],
  [
    'Vineweave Cloak',
    'Slip between the vines of Threadroot Jungle.',
    'Climb the north trail into Rimebell Reach.',
  ],
  [
    'Waterwalk Pearl',
    'Walk across deep water.',
    'Take the south trail from the Sunhoney arch into Threadroot Jungle.',
  ],
  ['Swift Bell', 'Walk another 20% faster.', 'Look along the west road in Cinderleaf Vale.'],
  [
    'Dawn Feather',
    'Walk another 30% faster.',
    'Cross the water to the little island southeast of the Lantern Fen arch.',
  ],
]
const has = (id) => state.gear.includes(id)
function gate(s) {
  if (s.bio === 2 && !has(1)) return 1
  if (s.bio === 4 && !has(2)) return 2
  if (s.depth > 0.19 && s.bio !== 2 && !has(3)) return 3
  return 0
}
const preferred = (type, v) => {
  // Special diets beyond the starting meadows. A golden form always
  // wants the luminous form of its own species' favourite fruit.
  if (v === 2) return { 1: 0, 2: 6, 3: 1, 4: 7, 7: 8, 8: 9, 9: 4 }[type] ?? type
  return type
}
const animalKey = (type, v) => type * 4 + v
const foodKey = (type, gold) => type + (gold ? fruits.length : 0)
const foodName = (id) => (id >= fruits.length ? 'Shiny ' : '') + fruits[id % fruits.length].name
const animalName = (key) => species[key >> 2].colors[key % 4] + ' ' + species[key >> 2].name
const diet = (key) => foodKey(preferred(key >> 2, key % 4), key % 4 === 3)
function wild(p, type, v) {
  return { ...p, kind: 'animal', type, v, key: animalKey(type, v), phase: (p.x * 71 + p.z * 31) % TAU }
}
const siteId = (p) => keyOf(p.x.toFixed(3), p.z.toFixed(3))
const food = (p, type, gold = false) => ({ ...p, kind: 'fruit', type, gold, key: foodKey(type, gold) })
const natives = biomes.map((_, bio) => species.flatMap((s, type) => (s.bio === bio ? [type] : [])))
const populations = new Map()
const outerSpecies = (type) => type === 6 || type === 7 || type === 8
// Each coat has a permanent refuge, even in a seed with very few random
// sightings. Use different stretches of its native biome for each colour.
function refuges(type) {
  const bio = species[type].bio
  const choices = []
  for (let i = -8; i <= 8; i++)
    for (let j = -8; j <= 8; j++) {
      if (region(i, j) !== bio) continue
      const center = centerOf(i, j)
      const d = dist(origin, center)
      choices.push({ center, d, rank: d + (chunkSeed(i, j, type + 56) % SPAN) })
    }
  choices.sort((a, b) => a.rank - b.rank)
  const areas = [homeOf(bio)]
  for (const limit of [230, 370, 570]) {
    const far = choices.find(({ d, center }) => d >= limit && areas.every((c) => dist(c, center) >= 180))
    areas.push(far?.center ?? areas[0])
  }
  return areas
}
// Look for a dry clearing off the path. The path itself is always dry,
// so it also provides a safe fallback beside lakes and marshes.
function clearing(center, axis, distance, rand, nearTrail = false) {
  const x = center.x + (axis ? 0 : distance)
  const z = center.z + (axis ? distance : 0)
  const path = axis
    ? point(x - 3.1 * sin(z * 0.088) * sin((z * Math.PI) / SPAN), z)
    : point(x, z - 3.1 * sin(x * 0.103) * sin((x * Math.PI) / SPAN))
  const side = rand() < 0.5 ? -1 : 1
  if (!nearTrail)
    for (let n = 0; n < 20; n++) {
      const p = offset(path, axis ? 0 : Math.PI / 2, (n % 2 ? -side : side) * (10 + rand() * 32))
      if (!surface(p).depth && sanctuaries.every((q) => dist(p, q) > 8)) return p
    }
  return offset(path, axis ? 0 : Math.PI / 2, side * 1.9)
}
function setupWorld(value, sightings = {}) {
  seed = value
  populations.clear()
  island = landing(seed)
  const rand = random(seed)
  const east = 94 + rand() * 22,
    north = -94 - rand() * 23,
    south = 94 + rand() * 22,
    west = -94 - rand() * 21
  treasures = [
    point(-4.5, -3.55),
    point(east, -3.1 * sin(east * 0.103) * sin((east * Math.PI) / SPAN)),
    point(-3.1 * sin(north * 0.088) * sin((north * Math.PI) / SPAN), north),
    point(128 - 3.1 * sin(south * 0.088) * sin((south * Math.PI) / SPAN), south),
    point(west, -3.1 * sin(west * 0.103) * sin((west * Math.PI) / SPAN)),
    point(24, 151),
  ].map((p, key) => ({ ...p, kind: 'gear', key }))
  sanctuaries = [
    wild(point(3.49, 1.08), 0, 0),
    food(point(2.07, 3.04), 0),
    wild(offset(origin, bridgeDir + 0.09, 28), 5, 0),
    food(clearing(origin, 0, 47, rand, true), 5),
    ...treasures,
  ]
  for (let type = 0; type < species.length; type++) {
    const areas = refuges(type)
    const home = areas[0]
    // The first resident of a season lives near its approach road. Look
    // beyond the arch for food, and farther afield for the second species.
    if (home.x || home.z) {
      const axis = home.z !== 0
      const inward = -Math.sign(axis ? home.z : home.x)
      const outer = outerSpecies(type)
      const d = inward * (outer ? -42 : 37 + rand() * 7)
      sanctuaries.push(wild(clearing(home, axis, d, rand, true), type, 0))
      // In an outer orchard the rare coat is north of the arch, so
      // reserve its fruit on the south side, well away from that sighting.
      const gap = 21 + rand() * 11
      const orchard = outer ? clearing(areas[1], true, gap, rand) : clearing(home, axis, -inward * gap, rand)
      sanctuaries.push(food(orchard, type))
    }
    const dir = type < 5 ? 1 : -1
    for (let v = 1; v <= 3; v++) {
      const p = clearing(areas[v], v % 2, dir * (31 + rand() * 12), rand)
      sanctuaries.push(wild(p, type, v))
    }
    sanctuaries.push(food(clearing(areas[2], 0, -dir * 22, rand), type, true))
  }
  // Old saves can include a rare sighting from the original, denser world.
  // Keep the remembered individuals, without retaining their entire chunks.
  for (const [key, p] of Object.entries(sightings)) {
    if (!sanctuaries.some((q) => q.kind === 'animal' && q.key === +key && dist(p, q) < 0.01))
      sanctuaries.push(wild(p, key >> 2, key % 4))
  }
}

// Plan a whole region at a time so neighbouring chunks share the same
// spacing rules. Only keep a small cache of coordinates, never the models.
function population(i, j) {
  const id = keyOf(i, j)
  if (populations.has(id)) return populations.get(id)
  const c = centerOf(i, j),
    bio = region(i, j),
    types = natives[bio]
  const rand = random(chunkSeed(i, j, 99))
  const sites = sanctuaries.filter((p) => Math.round(p.x / SPAN) === i && Math.round(p.z / SPAN) === j)
  const spot = (radius) => point(c.x + (rand() * 2 - 1) * radius, c.z + (rand() * 2 - 1) * radius)
  const valid = (p) => {
    const s = surface(p)
    return s.bio === bio && !s.depth && s.trail > 1.7 && dist(p, c) > 5 && dist(p, origin) > 38
  }
  // One ordinary fruit per native species in most regions. The more
  // elusive residents forage in distant stands of the same biome.
  for (const type of types) {
    if (outerSpecies(type) && dist(c, origin) < 230) continue
    for (const shiny of [false, true]) {
      if (shiny && (dist(c, origin) < 370 || rand() > 0.12)) continue
      if (sites.some((q) => q.kind === 'fruit' && q.key === foodKey(type, shiny))) continue
      for (let n = 0; n < 45; n++) {
        const p = spot(48)
        if (!valid(p) || sites.some((q) => dist(p, q) < (q.kind === 'gear' ? 8 : 32))) continue
        sites.push(food(p, type, shiny))
        break
      }
    }
  }
  const count = i || j ? 10 + Math.floor(rand() * 5) : 5
  for (let n = 0; n < count; n++) {
    const roll = rand()
    const type = types[Math.floor(rand() * types.length)]
    for (let t = 0; t < 18; t++) {
      const p = spot(56),
        d = dist(p, origin)
      if (!valid(p) || (outerSpecies(type) && d < 165)) continue
      const v = roll < 0.005 && d > 480 ? 3 : roll < 0.03 && d > 310 ? 2 : roll < 0.13 && d > 175 ? 1 : 0
      const tooClose = sites.some((q) => {
        if (q.kind === 'gear') return dist(p, q) < 7
        if (q.kind === 'fruit') return dist(p, q) < (q.key === diet(animalKey(type, v)) ? 32 : 14)
        return dist(p, q) < (q.type === type && q.v !== v ? 42 : 19)
      })
      if (tooClose) continue
      sites.push(wild(p, type, v))
      break
    }
  }
  if (populations.size >= 24) populations.delete(populations.keys().next().value)
  populations.set(id, sites)
  return sites
}

const plantsByBio = [
  ['cherry', 'cherry', 'pine', 'pine', 'pillar', 'crystal', 'lamp'],
  ['cherry', 'pine', 'cherry', 'fungus', 'cherry', 'pillar', 'lamp'],
  ['icepine', 'icepine', 'spire', 'icepine', 'spire', 'crystal', 'lamp'],
  ['palm', 'palm', 'palm', 'cherry', 'nest', 'pillar', 'lamp'],
  ['liana', 'liana', 'cherry', 'liana', 'liana', 'fungus', 'pillar'],
  ['willow', 'willow', 'willow', 'fungus', 'fungus', 'lamp', 'crystal'],
]
function generate(i, j) {
  const rand = random(chunkSeed(i, j, 32))
  const inside = (p) => Math.floor(p.x / SIDE) === i && Math.floor(p.z / SIDE) === j
  const sites = population(Math.round(((i + 0.5) * SIDE) / SPAN), Math.round(((j + 0.5) * SIDE) / SPAN))
  const items = sites.filter(inside).map((p) => ({ ...p }))
  const props = []
  const p0 = centerOf(Math.round((i * SIDE) / SPAN), Math.round((j * SIDE) / SPAN))
  if (inside(p0) && (p0.x || p0.z)) props.push({ ...p0, kind: 'arch', size: 1, bio: surface(p0).bio })
  const spot = (margin) =>
    point(i * SIDE + margin + rand() * (SIDE - 2 * margin), j * SIDE + margin + rand() * (SIDE - 2 * margin))
  const borderSites = sites.filter(
    (q) =>
      !inside(q) &&
      Math.abs(q.x - (i + 0.5) * SIDE) < SIDE * 0.8 &&
      Math.abs(q.z - (j + 0.5) * SIDE) < SIDE * 0.8,
  )
  const spaced = (p, r) =>
    items.every((q) => dist(p, q) > r) &&
    borderSites.every((q) => dist(p, q) > r) &&
    dist(p, p0) > 3.6 &&
    dist(p, origin) > 21
  const pick = (arr) => arr[Math.floor(rand() * arr.length)]
  for (let k = 0; k < 22; k++) {
    const p = spot(1.72),
      s = sample(p.x, p.z)
    if (!spaced(p, 2.1) || s.depth > 0 || s.trail < 2.66 || props.some((q) => dist(p, q) < 3.15)) continue
    if (rand() > 0.19 + 0.68 * s.patch) continue
    const kind = pick(plantsByBio[s.bio])
    props.push({ ...p, kind, size: 0.65 + rand() * 0.48, bio: s.bio })
  }
  for (const p of items) {
    p.y = groundY(p)
    p.id = siteId(p)
  }
  return { i, j, items, props }
}
function obstacle(p, list) {
  if (p.kind === 'arch') {
    for (const s of [-1, 1])
      list.push({ ...offset(p, p === island.props.at(-1) ? island.dir + Math.PI / 2 : 0, 1.86 * s), r: 0.8 })
  } else if (p.kind !== 'nest') {
    const r = { lamp: 0.33, pillar: 0.57, crystal: 0.55, spire: 1, fungus: 0.83 }[p.kind] || 0.51
    list.push({ ...p, r: r * p.size + 0.21 })
  }
}
